// 📺 Trivia Cast: trivia with a shared TV screen.
// One device casts the questions and scores to the TV; everyone answers on their phone.
// It uses the same question decks as Trivia (see drawTriviaQuestions).
import { newWhack, whackHit, whackSkunk, whackPlayerGone } from './whackGame.js';
import { guardCreateRoom } from '../db/gameVisibility.js';
import { randomUUID } from "crypto";
import { drawTriviaQuestions, normalizeExpansion, normalizeLevel, normalizeRounds } from "../db/drawCards.js";
import TriviaAnswer from "../models/TriviaAnswer.js";
import { startRoomJanitor } from "./roomJanitor.js";
import { handleBotLobby, botLater, clearBotTimers, nobodyLeft } from "./bots.js";
import { botAnswer, answerDelay } from "./triviaBot.js";

const activeTCRooms = {};

// Lets the HTTP side (voice-overs) check that a room is real and still open
export const getTriviaCastRoom = (roomCode) => activeTCRooms[roomCode] || null;

// --- Game pacing ---
const QUESTION_TIME = 25 * 1000;    // time to answer
const REVEAL_TIME = 7 * 1000;       // the right answer on screen, at least
// The TV reads the question again and then the answer: a long question can take longer than REVEAL_TIME, and the
// scores coming up would cut the narrator off mid-answer. So a TV that says it's reading ('reveal_reading') gets the
// answer held until it's done ('reveal_read'), plus a moment, and never longer than this:
const REVEAL_READING_MAX = 20 * 1000;
const AFTER_READING_MS = 1500;
const SCOREBOARD_TIME = 6 * 1000;   // scores between questions
const ROUND_INTRO_BACKUP_MS = 8 * 1000;   // the "Round 3" card, if the TV never says it's done
const DEFAULT_QUESTIONS = 5;

// --- Scoring ---
const CORRECT_POINTS = 100;         // for a right answer
// Extra points for answering instantly, fading to 0 at the buzzer.
// Switched off for now (flat scoring). Set it to e.g. 50 to turn the speed bonus on;
// each player's answer time is already recorded as `answeredAt`.
const SPEED_BONUS = 0;

// What the screens are allowed to see. During a question the right answer stays on
// the server, and nobody can see what anyone else picked.
const getSafeRoom = (room) => {
    if (!room) return null;
    const isAnswerPublic = room.gameState === 'reveal' || room.gameState === 'scoreboard';
    const question = room.questions?.[room.questionIndex];

    const players = {};
    Object.values(room.players).forEach((p) => {
        players[p.id] = {
            id: p.id,
            name: p.name,
            avatar: p.avatar || null,
            score: p.score,
            isCaster: p.isCaster,
            isBot: !!p.isBot,
            isPlayerHost: p.isPlayerHost,
            isConnected: p.isConnected,
            joinOrder: p.joinOrder,
            hasAnswered: p.hasAnswered,
            currentAnswer: isAnswerPublic ? p.currentAnswer : null,
            lastCorrect: isAnswerPublic ? p.lastCorrect : null,
            lastPoints: isAnswerPublic ? p.lastPoints : 0,
        };
    });

    const isPlaying = ['question', 'reveal', 'scoreboard'].includes(room.gameState);

    return {
        roomCode: room.roomCode,
        gameState: room.gameState,
        expansion: room.expansion,
        hostId: room.hostId,
        currentRound: room.questionIndex + 1,
        totalRounds: room.questions?.length || room.totalRounds,
        endTime: room.endTime,
        isGameOver: room.isGameOver,
        whack: room.whack ? { scores: room.whack.scores } : null,   // 🔨 the lobby game's scores
        isPaused: !!room.isPaused,
        players,
        question: isPlaying && question ? {
            text: question.question,
            category: question.category,
            options: room.options,
        } : null,
        correctAnswer: isAnswerPublic && question ? question.correct_answer : null,
    };
};

// ⏸️ Each room runs one clock at a time (the question, the reveal, the scoreboard). Starting one through
// here remembers what it will do and when, so the caster can pause and pick up exactly where it left off.
const setRoomTimer = (room, fn, ms) => {
    if (room.timerId) clearTimeout(room.timerId);
    room.timerId = null;
    room.timerFn = fn;
    if (room.isPaused) {
        room.pausedTimerLeft = ms;
        return;
    }
    room.timerDueAt = Date.now() + ms;
    room.timerId = setTimeout(() => {
        room.timerId = null;
        room.timerFn = null;
        fn();
    }, ms);
};

const pauseRoom = (room) => {
    if (room.isPaused) return;
    const now = Date.now();
    room.isPaused = true;
    room.pausedAt = now;
    room.pausedTimerLeft = room.timerId ? Math.max(0, room.timerDueAt - now) : null;
    if (room.timerId) clearTimeout(room.timerId);
    room.timerId = null;
    // The screens count down to endTime: with none, every countdown holds still
    room.pausedEndTimeLeft = room.endTime ? Math.max(0, room.endTime - now) : null;
    room.endTime = null;
};

const resumeRoom = (room) => {
    if (!room.isPaused) return;
    const now = Date.now();
    const pausedFor = now - room.pausedAt;
    // Speed bonuses and the saved answer times shouldn't include the break
    if (room.questionStartedAt) room.questionStartedAt += pausedFor;
    if (room.revealStartedAt) room.revealStartedAt += pausedFor;
    Object.values(room.players).forEach((p) => { if (p.answeredAt) p.answeredAt += pausedFor; });
    const { pausedTimerLeft, pausedEndTimeLeft } = room;
    room.isPaused = false;   // first, so the clock below really starts
    room.pausedAt = null;
    room.pausedTimerLeft = null;
    room.pausedEndTimeLeft = null;
    if (pausedEndTimeLeft !== null) room.endTime = now + pausedEndTimeLeft;
    if (room.timerFn && pausedTimerLeft !== null) setRoomTimer(room, room.timerFn, pausedTimerLeft);
};

const makeRoomCode = () => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let code;
    do {
        code = 'Q';
        for (let i = 0; i < 3; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    } while (activeTCRooms[code]);
    return code;
};

// 📊 Save how everyone answered this question (the triviaanswers collection).
// Runs in the background: a database hiccup must never hold up the game.
const recordAnswers = (room, question) => {
    // 🤖 Bots' answers aren't real players' answers: they stay out of the stats
    const players = Object.values(room.players).filter(p => !p.isCaster && !p.isBot && (p.isConnected || p.hasAnswered));

    const rows = players.map((p) => ({
        gameId: room.gameId,
        roomCode: room.roomCode,
        expansion: room.expansion,
        playerCount: players.length,

        questionId: question._id,
        questionText: question.question,
        questionExpansion: question.expansion || 'core',
        category: question.category,
        difficulty: question.difficulty,
        questionNumber: room.questionIndex + 1,
        totalQuestions: room.questions.length,
        options: room.options,
        correctAnswer: question.correct_answer,
        correctPosition: room.options.indexOf(question.correct_answer),

        playerId: p.playerId,
        playerName: p.name,

        answer: p.currentAnswer,
        answerPosition: p.currentAnswer ? room.options.indexOf(p.currentAnswer) : null,
        isCorrect: !!p.lastCorrect,
        responseTimeMs: p.answeredAt ? p.answeredAt - room.questionStartedAt : null,
        timeLimitMs: QUESTION_TIME,
        pointsAwarded: p.lastPoints || 0,
    }));

    if (rows.length === 0) return;
    TriviaAnswer.insertMany(rows).catch((err) => {
        console.error('[Trivia Cast] Could not save answers:', err.message);
    });
};

export default function registerTriviaCastNamespace(TCNS) {

    const broadcast = (roomCode) => {
        TCNS.to(roomCode).emit('room_updated', getSafeRoom(activeTCRooms[roomCode]));
    };

    const answeringPlayers = (room) => Object.values(room.players).filter(p => !p.isCaster && p.isConnected);
    // The people (not bots) still here: the room leader is always one of them
    const leaderCandidates = (room) => answeringPlayers(room).filter(p => !p.isBot);

    // --- A player taps an answer (a phone, or a bot) ---
    const takeAnswer = (roomCode, player, answer) => {
        const room = activeTCRooms[roomCode];
        if (!room || !player || player.isCaster) return;
        if (room.gameState !== 'question' || player.hasAnswered || room.isPaused) return;
        if (!room.options.includes(answer)) return;

        player.currentAnswer = answer;
        player.answeredAt = Date.now();
        player.hasAnswered = true;

        if (answeringPlayers(room).every(p => p.hasAnswered)) {
            revealAnswer(roomCode);
        } else {
            broadcast(roomCode);
        }
    };

    // 🤖 Each bot taps an answer a while into the question (the same question: a late tap for an old one is dropped)
    const botsAnswer = (roomCode, room) => {
        const question = room.questions[room.questionIndex];
        const index = room.questionIndex;
        Object.values(room.players).filter((p) => p.isBot).forEach((bot) => {
            botLater(room, answerDelay(QUESTION_TIME), () => {
                if (activeTCRooms[roomCode] !== room || room.gameState !== 'question' || room.questionIndex !== index) return;
                takeAnswer(roomCode, bot, botAnswer(room.options, question.correct_answer, question.difficulty));
            });
        });
    };

    // --- Put the next question on screen and start the clock ---
    const startQuestion = (roomCode) => {
        const room = activeTCRooms[roomCode];
        if (!room) return;

        const question = room.questions[room.questionIndex];
        // Same shuffled order on the TV and on every phone
        room.options = [...question.incorrect_answers.flat(), question.correct_answer]
            .sort(() => Math.random() - 0.5);

        Object.values(room.players).forEach((p) => {
            p.hasAnswered = false;
            p.currentAnswer = null;
            p.answeredAt = null;
            p.lastCorrect = null;
            p.lastPoints = 0;
        });

        room.gameState = 'question';
        room.questionStartedAt = Date.now();
        room.endTime = room.questionStartedAt + QUESTION_TIME;
        setRoomTimer(room, () => revealAnswer(roomCode), QUESTION_TIME + 500);

        broadcast(roomCode);
        botsAnswer(roomCode, room);
    };

    // --- Time's up (or everyone answered): score it and show the right answer ---
    const revealAnswer = (roomCode) => {
        const room = activeTCRooms[roomCode];
        if (!room || room.gameState !== 'question') return;

        if (room.timerId) {
            clearTimeout(room.timerId);
            room.timerId = null;
        }

        const question = room.questions[room.questionIndex];

        Object.values(room.players).forEach((p) => {
            if (p.isCaster) return;
            p.lastCorrect = p.currentAnswer === question.correct_answer;
            if (p.lastCorrect) {
                // Faster answers earn more of the bonus
                const timeLeft = Math.max(0, room.endTime - (p.answeredAt || room.endTime));
                p.lastPoints = CORRECT_POINTS + Math.round(SPEED_BONUS * (timeLeft / QUESTION_TIME));
                p.score += p.lastPoints;
            } else {
                p.lastPoints = 0;
            }
        });

        recordAnswers(room, question);

        room.gameState = 'reveal';
        room.endTime = null;
        room.revealStartedAt = Date.now();
        room.revealReading = false;
        room.revealRead = false;
        broadcast(roomCode);

        setRoomTimer(room, () => showScoreboard(roomCode, room), REVEAL_TIME);
    };

    // --- Scores between questions; after the last question this is the final screen ---
    const showScoreboard = (roomCode, room) => {
        if (activeTCRooms[roomCode] !== room || room.gameState !== 'reveal') return;

        room.isGameOver = room.questionIndex + 1 >= room.questions.length;
        room.gameState = 'scoreboard';
        broadcast(roomCode);

        if (room.isGameOver) return; // stay on the final standings

        setRoomTimer(room, () => {
            if (activeTCRooms[roomCode] !== room || room.gameState !== 'scoreboard') return;
            startRoundIntro(roomCode, room);
        }, SCOREBOARD_TIME);
    };

    // --- 🎬 "Round 3" on the TV and "Next: Round 3" on the phones, while the narrator calls it ---
    const startRoundIntro = (roomCode, room) => {
        room.questionIndex += 1;
        room.gameState = 'round_intro';
        room.endTime = null;
        // The TV says when the narrator is done ('round_intro_read'); this is the backup for a TV that never does
        setRoomTimer(room, () => {
            if (activeTCRooms[roomCode] !== room || room.gameState !== 'round_intro') return;
            startQuestion(roomCode);
        }, ROUND_INTRO_BACKUP_MS);
        broadcast(roomCode);
    };

    // --- A phone (or the TV) dropped out of a room ---
    const playerLeftRoom = (socketId, roomCode) => {
        const room = activeTCRooms[roomCode];
        const player = room?.players[socketId];
        if (!room || !player) return;

        player.isConnected = false;
        console.log(`[Trivia Cast] ${player.name} left room ${roomCode}`);

        // Nobody left at all (bots don't count): tidy the room away after 5 minutes
        if (nobodyLeft(room.players)) {
            room.destroyTimer = setTimeout(() => {
                console.log(`[Trivia Cast] Destroying abandoned room ${roomCode}`);
                if (room.timerId) clearTimeout(room.timerId);
                clearBotTimers(room);
                delete activeTCRooms[roomCode];
            }, 5 * 60 * 1000);
        }

        // Everyone who is still here has answered: no need to wait for the clock (a pause waits until it's over)
        if (room.gameState === 'question' && !room.isPaused) {
            const remaining = answeringPlayers(room);
            if (remaining.length > 0 && remaining.every(p => p.hasAnswered)) revealAnswer(roomCode);
        }

        // The room leader left: hand the start button to the next player
        if (socketId === room.hostId) {
            const next = leaderCandidates(room).sort((a, b) => a.joinOrder - b.joinOrder)[0];
            if (next) {
                room.hostId = next.id;
                Object.values(room.players).forEach(p => { p.isPlayerHost = p.id === next.id; });
            }
        }

        broadcast(roomCode);
    };

    // --- End a game for everyone still in it ---
    const closeRoom = (roomCode, message) => {
        const room = activeTCRooms[roomCode];
        if (!room) return;
        if (room.timerId) clearTimeout(room.timerId);
        if (room.destroyTimer) clearTimeout(room.destroyTimer);
        clearBotTimers(room);

        console.log(`[Trivia Cast] Room ${roomCode} closed: ${message}`);
        TCNS.to(roomCode).emit('room_closed', { roomCode, message });
        TCNS.in(roomCode).socketsLeave(roomCode);
        delete activeTCRooms[roomCode];
    };

    // --- Same players, fresh game (the caster tapped "Play Again" on the final scores) ---
    const resetForNewGame = (roomCode) => {
        const room = activeTCRooms[roomCode];
        if (!room) return;

        if (room.timerId) clearTimeout(room.timerId);
        room.timerId = null;
        clearBotTimers(room);

        // Players who left during the last game don't come along (the bots do)
        Object.keys(room.players).forEach((id) => {
            const p = room.players[id];
            if (!p.isCaster && !p.isConnected) delete room.players[id];
        });

        Object.values(room.players).forEach((p) => {
            p.score = 0;
            p.hasAnswered = false;
            p.currentAnswer = null;
            p.answeredAt = null;
            p.lastCorrect = null;
            p.lastPoints = 0;
            p.isPlayerHost = false;
        });

        // The first player still here leads again (they get the "Everyone's in!" button)
        const leader = Object.values(room.players)
            .filter((p) => !p.isCaster && !p.isBot)
            .sort((a, b) => a.joinOrder - b.joinOrder)[0];
        if (leader) leader.isPlayerHost = true;
        room.hostId = leader ? leader.id : null;

        room.gameId = randomUUID();   // a new game in the saved stats
        room.isPaused = false;
        room.pausedAt = null;
        room.gameState = 'lobby';
        room.whack = newWhack();      // 🔨 a fresh lobby game too
        room.questions = null;        // a fresh set is drawn when the game starts
        room.questionIndex = 0;
        room.options = [];
        room.endTime = null;
        room.isGameOver = false;

        console.log(`[Trivia Cast] Room ${roomCode}: playing again.`);
        broadcast(roomCode);
    };

    // --- One device, one game (see the same helper in couchcast_handler.js) ---
    const leaveOtherRooms = (socket, exceptCode) => {
        Object.keys(activeTCRooms).forEach((code) => {
            if (code === exceptCode) return;
            const player = activeTCRooms[code].players[socket.id];
            if (!player) return;

            socket.leave(code);
            if (player.isCaster) closeRoom(code, 'The host ended that game.');
            else playerLeftRoom(socket.id, code);
        });
    };

    // 🧹 Close rooms that are empty, finished or idle

    startRoomJanitor({

        label: 'Trivia Cast',

        namespace: TCNS,

        rooms: activeTCRooms,

        isFinished: (room) => room.gameState === 'scoreboard' && !!room.isGameOver,

        closeRoom,

    });


    TCNS.on('connection', (socket) => {
        console.log(`[Trivia Cast] Connected: ${socket.id}`);

        // ---------- Event: Room Creation (the TV) ----------
        socket.on('createRoom', guardCreateRoom('triviacast', socket, (data) => {
            leaveOtherRooms(socket);
            const roomCode = makeRoomCode();

            activeTCRooms[roomCode] = {
                roomCode,
                gameId: randomUUID(),   // ties this game's saved answers together
                gameState: 'lobby',
                expansion: normalizeExpansion(data.expansion),
                totalRounds: normalizeRounds(data.totalRounds, DEFAULT_QUESTIONS),
                level: normalizeLevel(data.level),
                hostId: null,
                questions: null,
                questionIndex: 0,
                options: [],
                endTime: null,
                timerId: null,
                isGameOver: false,
                whack: newWhack(),
                playerCount: 0,
                players: {
                    [socket.id]: {
                        id: socket.id,
                        name: data.playerName || 'Caster',
                        score: 0,
                        isCaster: true,
                        isPlayerHost: false,
                        isConnected: true,
                        joinOrder: -1,
                        hasAnswered: false,
                    }
                }
            };

            socket.join(roomCode);
            socket.emit('roomCreated', { roomCode });
        }));

        // ---------- Event: Room Joining (phones, and the TV after a refresh) ----------
        socket.on('joinRoom', ({ roomCode, playerName, playerId, avatar } = {}) => {
            // 🙂 The avatar the player picked (a short id like "cat"; anything else is ignored)
            const cleanAvatar = typeof avatar === 'string' && /^[a-z0-9-]{1,24}$/.test(avatar) ? avatar : null;
            if (!roomCode) return;
            const code = roomCode.trim().toUpperCase();
            const room = activeTCRooms[code];
            if (!room) return socket.emit('joinError', 'Room not found!');

            leaveOtherRooms(socket, code);

            const requestedName = (playerName || 'Anonymous').trim();
            const joiningName = requestedName.toLowerCase();

            // A returning device: same saved ID and the same name
            const existingKey = Object.keys(room.players).find(
                (key) => room.players[key].playerId === playerId
                    && room.players[key].name.trim().toLowerCase() === joiningName
            );

            if (!existingKey) {
                const isNameTaken = Object.values(room.players).some(p => p.name.trim().toLowerCase() === joiningName);
                if (isNameTaken) return socket.emit('joinError', 'That name is already taken in this room. Pick another!');
            }

            socket.join(code);
            if (room.destroyTimer) {
                clearTimeout(room.destroyTimer);
                room.destroyTimer = null;
            }

            if (existingKey) {
                const player = room.players[existingKey];
                player.id = socket.id;
                player.isConnected = true;
                if (cleanAvatar) player.avatar = cleanAvatar;
                if (room.hostId === existingKey) room.hostId = socket.id;
                delete room.players[existingKey];
                room.players[socket.id] = player;
            } else {
                const isFirstPlayer = !Object.values(room.players).some(p => !p.isCaster && !p.isBot && p.isConnected);
                room.players[socket.id] = {
                    playerId,
                    avatar: cleanAvatar,
                    id: socket.id,
                    name: requestedName,
                    score: 0,
                    isCaster: false,
                    isPlayerHost: isFirstPlayer,
                    isConnected: true,
                    joinOrder: room.playerCount,
                    hasAnswered: false,
                    currentAnswer: null,
                    lastCorrect: null,
                    lastPoints: 0,
                };
                room.playerCount += 1;
                if (isFirstPlayer) {
                    Object.values(room.players).forEach(p => { p.isPlayerHost = p.id === socket.id; });
                    room.hostId = socket.id;
                }
            }

            broadcast(code);
        });

        // ---------- 🔨 Events: the lobby game. A player whacked someone's avatar, or tapped the skunk ----------
        // Scores can change many times a second: send them a few times a second at most
        const sendWhackScores = (roomCode, room) => {
            if (room.whackTimer) return;
            room.whackTimer = setTimeout(() => {
                room.whackTimer = null;
                if (activeTCRooms[roomCode]) broadcast(roomCode);
            }, 250);
        };
        socket.on('whack_hit', ({ roomCode, targetId, golden } = {}) => {
            const room = activeTCRooms[roomCode];
            if (!room) return;
            const target = whackHit(room, socket.id, targetId, !!golden);
            if (!target) return;
            socket.to(target.id).emit('whack_gotcha', { name: room.players[socket.id].name });
            sendWhackScores(roomCode, room);
        });
        socket.on('whack_skunk', ({ roomCode } = {}) => {
            const room = activeTCRooms[roomCode];
            if (room && whackSkunk(room, socket.id)) sendWhackScores(roomCode, room);
        });

        socket.on('disconnect', () => whackPlayerGone(socket.id));

        // ---------- Event: Room leader starts the game (lobby -> rules) ----------
        socket.on('startGame', async ({ roomCode } = {}) => {
            const room = activeTCRooms[roomCode];
            if (!room || room.gameState !== 'lobby') return;
            if (socket.id !== room.hostId && !room.players[socket.id]?.isCaster) return;

            try {
                const questions = await drawTriviaQuestions(room.expansion, room.totalRounds, room.level);
                if (!questions.length) return socket.emit('joinError', 'No trivia questions found in the database.');

                room.questions = questions;
                room.questionIndex = 0;
                room.gameState = 'rules';
                broadcast(roomCode);
            } catch (err) {
                console.error('[Trivia Cast] Error drawing questions:', err.message);
                socket.emit('joinError', 'Could not load the trivia questions.');
            }
        });

        // ---------- Event: Rules are done (rules -> first question) ----------
        socket.on('startQuestions', ({ roomCode } = {}) => {
            const room = activeTCRooms[roomCode];
            if (!room || room.gameState !== 'rules') return;
            if (socket.id !== room.hostId && !room.players[socket.id]?.isCaster) return;
            startQuestion(roomCode);
        });

        // ---------- Event: The caster wants another game with the same players ----------
        socket.on('playAgain', ({ roomCode } = {}) => {
            const room = activeTCRooms[roomCode];
            if (!room || !room.players[socket.id]?.isCaster) return;
            if (room.gameState !== 'scoreboard' || !room.isGameOver) return;
            resetForNewGame(roomCode);
        });

        // ---------- Event: The caster is done for the night ----------
        socket.on('endGame', ({ roomCode } = {}) => {
            const room = activeTCRooms[roomCode];
            if (!room || !room.players[socket.id]?.isCaster) return;
            socket.leave(roomCode);
            closeRoom(roomCode, 'Thanks for playing! The host ended the game.');
        });

        // ---------- ⏸️ Event: The caster pauses (or un-pauses) the game: every clock stops, and nobody can answer ----------
        socket.on('set_paused', ({ roomCode, paused } = {}) => {
            const room = activeTCRooms[roomCode];
            if (!room || !room.players[socket.id]?.isCaster) return;
            if (!['round_intro', 'question', 'reveal', 'scoreboard'].includes(room.gameState) || room.isGameOver) return;
            if (paused) pauseRoom(room); else resumeRoom(room);
            console.log(`[Trivia Cast] Room ${roomCode}: ${room.isPaused ? 'paused' : 'back on'}.`);
            // Everyone still here answered (or left) during the break: no need to wait for the clock
            const remaining = answeringPlayers(room);
            if (!room.isPaused && room.gameState === 'question' && remaining.length > 0 && remaining.every(p => p.hasAnswered)) {
                revealAnswer(roomCode);
            } else {
                broadcast(roomCode);
            }
        });

        // ---------- 🎬 Event: The TV finished announcing the round: on to the question ----------
        socket.on('round_intro_read', ({ roomCode, round } = {}) => {
            const room = activeTCRooms[roomCode];
            if (!room || !room.players[socket.id]?.isCaster || room.isPaused) return;
            if (room.gameState !== 'round_intro' || room.questionIndex + 1 !== round) return;
            if (room.timerId) clearTimeout(room.timerId);
            room.timerId = null;
            room.timerFn = null;
            startQuestion(roomCode);
        });

        // ---------- 🎙️ Events: The TV is reading the answer out, and has finished ----------
        // (an older TV page never says, and keeps the plain REVEAL_TIME)
        const revealRoomFor = (roomCode, round) => {
            const room = activeTCRooms[roomCode];
            if (!room || !room.players[socket.id]?.isCaster) return null;
            if (room.gameState !== 'reveal' || room.questionIndex + 1 !== round) return null;
            return room;
        };
        socket.on('reveal_reading', ({ roomCode, round } = {}) => {
            const room = revealRoomFor(roomCode, round);
            if (!room || room.revealReading || room.revealRead) return;
            room.revealReading = true;
            const shown = Date.now() - room.revealStartedAt;
            setRoomTimer(room, () => showScoreboard(roomCode, room), Math.max(0, REVEAL_READING_MAX - shown));
        });
        socket.on('reveal_read', ({ roomCode, round } = {}) => {
            const room = revealRoomFor(roomCode, round);
            if (!room || room.revealRead) return;
            room.revealRead = true;
            const shown = Date.now() - room.revealStartedAt;
            console.log(`[Trivia Cast] Room ${roomCode}: question ${round}'s answer read out after ${(shown / 1000).toFixed(1)}s.`);
            setRoomTimer(room, () => showScoreboard(roomCode, room), Math.max(REVEAL_TIME - shown, AFTER_READING_MS));
        });

        // ---------- Event: A player taps an answer ----------
        socket.on('submit_answer', ({ roomCode, answer } = {}) => {
            const room = activeTCRooms[roomCode];
            takeAnswer(roomCode, room?.players[socket.id], answer);
        });

        // ---------- 🤖 Events: The room leader (or the TV) adds and removes bots in the lobby ----------
        handleBotLobby(socket, {
            rooms: activeTCRooms,
            canControl: (room, s) => s.id === room.hostId || !!room.players[s.id]?.isCaster,
            fields: () => ({ score: 0, hasAnswered: false, currentAnswer: null, lastCorrect: null, lastPoints: 0 }),
            changed: (code) => broadcast(code),
        });

        // ---------- Event: Leave / Disconnect ----------
        socket.on('leaveRoom', ({ roomCode } = {}) => {
            const code = (roomCode || '').trim().toUpperCase();
            if (!activeTCRooms[code]?.players[socket.id]) return;
            socket.leave(code);
            playerLeftRoom(socket.id, code);
        });

        socket.on('disconnect', () => {
            Object.keys(activeTCRooms)
                .filter(code => activeTCRooms[code].players[socket.id])
                .forEach(code => playerLeftRoom(socket.id, code));
        });
    });
}
