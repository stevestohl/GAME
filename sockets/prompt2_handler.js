import { guardCreateRoom } from '../db/gameVisibility.js';
import { randomUUID } from "crypto";
import { drawCards, normalizeExpansion, normalizeRounds } from "../db/drawCards.js";
import { recordPromptRound } from "../db/recordPromptRound.js";
import { startRoomJanitor } from "./roomJanitor.js";
import { handleBotLobby, botLater, between } from "./bots.js";
import { botCard, botPrompt, botWinner } from "./couchcastBot.js";

const activePrompt2Rooms = {}; 

const NEW_HAND_COST = 50;   // 🔄 what a new set of answer cards costs (scores can go below zero)
const MAX_WRITE_IN = 120;

const createRoomLogic = (socket, roomsObject, playerName, expansion, totalRounds) => {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let finalRoomCode;
    do {   // never hand out a code that's already being played
        let randomLetters = '';
        for (let i = 0; i < 3; i++) {
            const randomIndex = Math.floor(Math.random() * alphabet.length);
            randomLetters += alphabet.charAt(randomIndex);
        }
        finalRoomCode = `P${randomLetters}`;
    } while (roomsObject[finalRoomCode]);
    
    roomsObject[finalRoomCode] = {
        roomCode: finalRoomCode,
        gameId: randomUUID(),   // ties this game's saved answers together
        gameState: 'lobby',
        expansion: expansion,
        totalRounds: totalRounds,
        hostId: socket.id,
        currentHostIndex: 0,
        currentRound:1,
        currentPrompt: null,
        players: {
            [socket.id]: {
                id: socket.id,
                name: playerName || 'Host',
                score: 0,
                hasSubmitted: false,
                currentAnswer: "",
                isPlayerHost: true
            }
        }
    };
    return {
        roomCode: finalRoomCode,
        players: Object.values(roomsObject[finalRoomCode].players)
    };
};

export default function registerPrompt2Namespace(promptNS) {
    // Everyone but the judge has answered: the judge's turn
    const judgeIfEveryoneAnswered = (roomCode, room) => {
        const regularPlayers = Object.keys(room.players).filter(id => id !== room.hostId);
        if (!regularPlayers.length || !regularPlayers.every(id => room.players[id].hasSubmitted)) return;
        room.gameState = 'judging';
        const anonymousSubmissions = regularPlayers.map(id => ({
            playerId: id,
            answer: room.players[id].currentAnswer
        })).sort(() => Math.random() - 0.5);

        promptNS.to(roomCode).emit('start_judging', {
            gameState: room.gameState,
            submissions: anonymousSubmissions
        });
        room.submissions = anonymousSubmissions;   // for a phone that comes back mid-judging
        botJudge(roomCode, room);
    };

    // ===================== 🤖 BOTS =====================
    // The judge's phone runs this game (it picks the prompt, the winner and when the next round starts), so when a bot
    // is the judge the server does those steps for it. Every other bot plays a card from a hand dealt like a phone's.
    const MIN_OF_EACH_KIND = 2;   // the same mix as a phone's hand (controllers/prompt2_controller.js)
    const HAND_SIZE = 7;

    // A bot's move, if the game is still at that part of that round
    const botStep = (roomCode, room, state, ms, move) => {
        const round = room.currentRound;
        botLater(room, ms, () => {
            if (activePrompt2Rooms[roomCode] !== room || room.gameState !== state || room.currentRound !== round) return;
            move();
        });
    };

    const botHand = async (expansion) => {
        const hand = [];
        for (const kind of ['action', 'thing']) {
            hand.push(...await drawCards('response', expansion, MIN_OF_EACH_KIND, hand.map((c) => c._id), { kinds: kind }));
        }
        hand.push(...await drawCards('response', expansion, HAND_SIZE - hand.length, hand.map((c) => c._id)));
        return hand;
    };

    // Writing: each bot but the judge plays a card after a moment (there's no clock in this game, so it never holds anyone up)
    const botsAnswer = (roomCode, room) => {
        Object.values(room.players).filter((p) => p.isBot && p.id !== room.hostId).forEach((bot) => {
            botStep(roomCode, room, 'writing', between(4000, 12000), async () => {
                let hand = [];
                try {
                    hand = await botHand(room.expansion);
                } catch (err) {
                    console.error('[Prompt 2] Could not deal a bot its hand:', err.message);
                }
                if (activePrompt2Rooms[roomCode] !== room || room.gameState !== 'writing') return;
                const play = botCard(hand, room.currentPrompt?.slot || 'any');
                takeAnswer(roomCode, room, bot, play ? play.card : { text: 'Something I found under the couch' });
            });
        });
    };

    // The judge is a bot: pick a prompt, crown a winner, or start the next round, whichever comes next
    const botJudge = (roomCode, room) => {
        const judge = room.players[room.hostId];
        if (!judge?.isBot) return;
        if (room.gameState === 'prompt_selection') {
            botStep(roomCode, room, 'prompt_selection', between(3000, 5000), async () => {
                let options = [];
                try {
                    options = await drawCards('prompt', room.expansion, 3);
                } catch (err) {
                    console.error('[Prompt 2] Could not draw prompts for a bot judge:', err.message);
                }
                if (activePrompt2Rooms[roomCode] !== room || room.gameState !== 'prompt_selection') return;
                selectPrompt(roomCode, room, botPrompt(options) || { text: 'The best thing about this couch is ____.' });
            });
        } else if (room.gameState === 'judging') {
            botStep(roomCode, room, 'judging', between(7000, 11000), () => {
                const winnerId = botWinner(room.submissions);
                if (winnerId) pickWinner(roomCode, room, winnerId, 'random');
            });
        } else if (room.gameState === 'winner_reveal') {
            botStep(roomCode, room, 'winner_reveal', between(6000, 9000), () => startNextRound(roomCode, room));
        }
    };

    // --- The judge picked a prompt (on their phone, or a bot did): everyone else answers ---
    const selectPrompt = (roomCode, room, selectedPrompt) => {
        room.gameState = 'writing';
        room.currentPrompt = selectedPrompt;
        room.writingStartedAt = Date.now();   // for response times in the saved stats
        Object.values(room.players).forEach(p => {
            p.hasSubmitted = false;
            p.currentAnswer = "";
            p.answeredAt = null;
        });
        promptNS.to(roomCode).emit('writing_phase_started', {
            gameState: room.gameState,
            prompt: room.currentPrompt
        });
        promptNS.to(roomCode).emit('room_updated', room);
        botsAnswer(roomCode, room);
    };

    // --- A player's answer: a card object from their hand, or their one write-in ---
    const takeAnswer = (roomCode, room, player, answer) => {
        if (!room || !player || player.id === room.hostId) return;
        // ✍️ One write-in per game, cleaned up by the server
        if (answer?.isWriteIn) {
            const text = String(answer.text || '').trim().slice(0, MAX_WRITE_IN);
            if (!text || player.hasUsedWriteIn) return;
            player.hasUsedWriteIn = true;
            answer = { text, isWriteIn: true };
        }
        player.currentAnswer = answer;
        player.hasSubmitted = true;
        player.answeredAt = Date.now();

        judgeIfEveryoneAnswered(roomCode, room);
        promptNS.to(roomCode).emit('room_updated', room);
    };

    // --- The judge picked the funniest answer (or a bot judge did, at random) ---
    const pickWinner = (roomCode, room, winningPlayerId, pickedBy = 'judge') => {
        // 📊 Save the round for later analysis (promptanswers collection), before the judge changes. No bots in it.
        const judge = room.players[room.hostId];
        recordPromptRound({
            game: 'prompt2',
            room,
            judge: judge?.isBot ? null : judge,
            players: Object.values(room.players).filter(p => p.id !== room.hostId && !p.isBot),
            winningPlayerId,
            pickedBy,
            pointsForWin: 100,
        });

        // 1. Calculate next host index
        const playerIds = Object.keys(room.players);
        room.currentHostIndex = (room.currentHostIndex + 1) % playerIds.length;
        const nextHostId = playerIds[room.currentHostIndex];
        const nextHost = room.players[nextHostId];

        // 2. Award points
        if (room.players[winningPlayerId]) {
            room.players[winningPlayerId].score += 100;
        }

        // 3. Determine if game is over (the host chose how many rounds)
        const isGameOver = room.currentRound >= (room.totalRounds || 3);

        // 4. Update Game State
        if (isGameOver) {
            room.gameState = 'scoreboard';
        } else {
            room.gameState = 'winner_reveal';
            room.currentRound += 1; // Only increment if we are continuing
        }

        // 5. Update host info
        Object.values(room.players).forEach(player => {
            player.isPlayerHost = (player.id === nextHostId);
        });
        room.hostId = nextHostId;

        // 6. Emit result
        room.roundResults = {
            gameState: room.gameState,
            winner: room.players[winningPlayerId],
            nextHostName: nextHost.name,
            isGameOver: isGameOver // <--- Your client-side listener uses this!
        };
        promptNS.to(roomCode).emit('round_ended', room.roundResults);

        promptNS.to(roomCode).emit('room_updated', room);
        botJudge(roomCode, room);
    };

    // --- The judge starts the next round (from the winner screen) ---
    const startNextRound = async (roomCode, room, judgeSocket = null) => {
        room.gameState = 'prompt_selection';

        Object.values(room.players).forEach(p => {
            p.hasSubmitted = false;
            p.currentAnswer = "";
        });

        if (judgeSocket) {
            const randomPrompts = await drawCards('prompt', room.expansion, 3);
            judgeSocket.emit('prompt_options', { prompts: randomPrompts });
        }
        promptNS.to(roomCode).emit('room_updated', room);
        botJudge(roomCode, room);
    };

    // 🚪 The leader removed a player (see safety.js)
    const removePlayer = (roomCode, socketId) => {
        const room = activePrompt2Rooms[roomCode];
        if (!room?.players[socketId] || socketId === room.hostId) return;
        delete room.players[socketId];
        room.currentHostIndex = Math.max(0, Object.keys(room.players).indexOf(room.hostId));   // whose turn it is hasn't changed
        if (room.gameState === 'writing') judgeIfEveryoneAnswered(roomCode, room);
        promptNS.to(roomCode).emit('room_updated', room);
    };
    // Why this player can't be removed right now, if they can't
    removePlayer.canRemove = (roomCode, socketId) => {
        const room = activePrompt2Rooms[roomCode];
        if (socketId === room?.hostId) return "They're the judge right now. You can remove them after this round.";
        if (room?.gameState === 'judging') return 'You can remove them once the judge has picked an answer.';
        return null;
    };

    // 🧹 Close rooms that are empty, finished or idle
    startRoomJanitor({
        label: 'Prompt 2',
        namespace: promptNS,
        rooms: activePrompt2Rooms,
        isFinished: (room) => room.gameState === 'scoreboard',
        removePlayer,
    });

    promptNS.on('connection', (socket) => {
        console.log(`[Prompt2 Socket] Player connected: ${socket.id}`);

    // ---- Event: Room Creation ------
    socket.on('createRoom', guardCreateRoom('prompt2', socket, (data) => {
        const nameToUse = data.playerName || 'Host';
        const { roomCode, players } = createRoomLogic(socket, activePrompt2Rooms, nameToUse, normalizeExpansion(data.expansion), normalizeRounds(data.totalRounds));
        
    socket.join(roomCode); 
    socket.emit('roomcreated', { roomCode, players });
}));

    // --- Event: Room Joining ---
    socket.on('joinRoom', ({ roomCode, playerName, playerId }) => {
        if (!roomCode) return;
        const code = roomCode.trim().toUpperCase();
        const currentRoom = activePrompt2Rooms[code];

        if (currentRoom) {
            socket.join(code);

            // 1. Construct the Payload (Inside the success block)
            const syncPayload = {
                gameState: currentRoom.gameState,
                roomData: currentRoom,
                // Use logical OR || to ensure empty arrays/objects if data doesn't exist yet
                currentPrompt: currentRoom.currentPrompt || null,
                promptOptions: currentRoom.promptOptions || [],
                submissions: currentRoom.submissions || [],
                roundResults: currentRoom.roundResults || null,
                playerStatus: currentRoom.players[playerId] || null
            };

            // 2. Emit the sync to the user who just joined
            socket.emit('sync_game_state', syncPayload);

            // 3. Handle Reconnection vs New Player Logic
            const existingPlayerKey = Object.keys(currentRoom.players).find(
                (key) => currentRoom.players[key].playerId === playerId
            );

            if (existingPlayerKey) {
                console.log(`[Reconnection] Player ${playerName} reconnected.`);
                const playerData = currentRoom.players[existingPlayerKey];
                playerData.id = socket.id;
                
                if (currentRoom.hostId === existingPlayerKey) {
                    currentRoom.hostId = socket.id;
                }
                
                delete currentRoom.players[existingPlayerKey];
                currentRoom.players[socket.id] = playerData;
                } else {
                    console.log(`[New Player] ${playerName} joined.`);
                    currentRoom.players[socket.id] = {
                        playerId: playerId,
                        id: socket.id,
                        name: playerName || 'Anonymous',
                        score: 0,
                        hasSubmitted: false,
                        currentAnswer: "",
                        isPlayerHost: socket.id === currentRoom.hostId 
                    };
                }
            
            // Broadcast the update to everyone else
            promptNS.to(code).emit('room_updated', currentRoom);
            } else {
                // If room doesn't exist
                socket.emit('errorMsg', 'Room not found!');
            }
});
            

        // --- Event: Show Rules ---
        socket.on('showRules', ({ roomCode }) => {
            const room = activePrompt2Rooms[roomCode];
            if (room && (socket.id === room.hostId || room.players[socket.id]?.isPlayerHost)) {
                room.hostId = socket.id; 
                room.gameState = 'rules';
                promptNS.to(roomCode).emit('room_updated', room);
            }
        });

        // --- Event: Start Prompt Selection (from Rules) ---
        socket.on('startPromptSelection', async ({ roomCode }) => {
            const room = activePrompt2Rooms[roomCode];
            if (room && socket.id === room.hostId) {
                try {
                    room.gameState = 'prompt_selection';
                    const randomPrompts = await drawCards('prompt', room.expansion, 3);
                    socket.emit('prompt_options', { prompts: randomPrompts });
                    promptNS.to(roomCode).emit('room_updated', room);
                } catch (err) { console.error(err); }
            }
        });

        // --- Event: Host Selects 1 of the 3 Prompts ---
        socket.on('select_prompt', ({ roomCode, selectedPrompt }) => {
            const room = activePrompt2Rooms[roomCode];
            if (room && socket.id === room.hostId) selectPrompt(roomCode, room, selectedPrompt);
        });

        // --- Event: Player Submits Their Answer ---
        socket.on('submit_answer', ({ roomCode, answer } = {}) => {
            const room = activePrompt2Rooms[roomCode];
            takeAnswer(roomCode, room, room?.players[socket.id], answer);
        });

        // --- 🔄 Event: A player pays for new answer cards (their phone deals itself a new hand) ---
        socket.on('new_hand', ({ roomCode } = {}) => {
            const room = activePrompt2Rooms[roomCode];
            const player = room?.players[socket.id];
            if (!player || room.gameState !== 'writing' || socket.id === room.hostId || player.hasSubmitted) return;
            player.score -= NEW_HAND_COST;
            promptNS.to(roomCode).emit('room_updated', room);
        });

        // --- Event: Reveal Choices (for the judge) ---
        socket.on('reveal_choices', ({ roomCode }) => {
            const room = activePrompt2Rooms[roomCode];
            if (room && socket.id === room.hostId) {
                room.gameState = 'judging'; 
                promptNS.to(roomCode).emit('room_updated', room);
            }
        });

        // --- Event: Host Picks the Winning Answer ---
        socket.on('pick_winner', ({ roomCode, winningPlayerId }) => {
            const room = activePrompt2Rooms[roomCode];
            if (!room || socket.id !== room.hostId) return;
            pickWinner(roomCode, room, winningPlayerId);
        });

        // --- Event: Host Starts the Next Round ---
        socket.on('nextRound', async ({ roomCode }) => {
            const room = activePrompt2Rooms[roomCode];
            if (room && socket.id === room.hostId) {
                try {
                    await startNextRound(roomCode, room, socket);
                    console.log(`[BACKEND] Next round started for ${roomCode}.`);
                } catch (err) {
                    console.error("Error starting next round:", err);
                }
            }
        });

        // --- 🤖 Events: The host adds and removes bots in the lobby ---
        handleBotLobby(socket, {
            rooms: activePrompt2Rooms,
            canControl: (room, sock) => sock.id === room.hostId,
            fields: () => ({ score: 0, hasSubmitted: false, currentAnswer: "", hasUsedWriteIn: false }),
            changed: (code, room) => promptNS.to(code).emit('room_updated', room),
        });

        // --- Event: Handle Disconnection ---
        socket.on('disconnect', () => {
        });
    });
}