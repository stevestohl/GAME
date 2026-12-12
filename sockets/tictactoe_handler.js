import { guardCreateRoom } from '../db/gameVisibility.js';
import { startRoomJanitor } from "./roomJanitor.js";
import { botLater, between, pickBotName } from "./bots.js";
import { botMove, winnerOf } from "./tictactoeBot.js";
// In-memory state storage for Tic-Tac-Toe game rooms
const activeTictactoeRooms = {};

const generateTttRoomCode = () => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; 
  let code;
  do {   // never hand out a code that's already being played
    code = 'T';
    for (let i = 0; i < 3; i++) {
      const randomIndex = Math.floor(Math.random() * alphabet.length);
      code += alphabet.charAt(randomIndex);
    }
  } while (activeTictactoeRooms[code]);
  return code;
};

export default function registerTicTacToeNamespace(namespace) {
  // 🧹 Close rooms that are empty or idle
  startRoomJanitor({ label: 'Tic-Tac-Toe', namespace, rooms: activeTictactoeRooms });

  // 🤖 Playing the computer: it's O, so it moves after each of the host's X's (after a moment's "thought")
  const botTurn = (code, room) => {
    if (!room.guestIsBot || room.isNext || winnerOf(room.board)) return;
    const board = [...room.board];
    botLater(room, between(600, 1400), () => {
      // Still the same game, and still its turn on the same board
      if (activeTictactoeRooms[code] !== room || room.isNext || room.board.join(',') !== board.join(',')) return;
      const square = botMove(room.board, 'O');
      if (square === null || square === undefined || room.board[square]) return;
      room.board = room.board.map((cell, i) => (i === square ? 'O' : cell));
      room.isNext = true;
      namespace.to(code).emit('roomUpdate', room);
    });
  };

  namespace.on('connection', (socket) => {
    console.log("SERVER: A client reached the Tic-Tac-Toe engine!");
    
    // 1. Room Creation
    socket.on('createRoom', guardCreateRoom('tictactoe', socket, ({ hostName }) => {
      const roomCode = generateTttRoomCode();

      activeTictactoeRooms[roomCode] = {
        board: Array(9).fill(''), 
        isNext: true,
        status: 'waiting',         
        hostName: hostName || 'Anonymous',
        hostId: socket.id,
        guestName: '',
        guestId: ''
      };

      console.log(`SERVER: Room ${roomCode} created by ${hostName}`);
      socket.join(roomCode);
      socket.emit('roomCreated', { roomCode });
    }));

    // 2. Room Joining
    socket.on('joinRoom', (payload) => {
      const { roomCode, playerName, playerRole } = payload;
      
      if (!roomCode) {
        return socket.emit('errorMsg', 'Room code is missing.');
      }
      
      const code = roomCode.trim().toUpperCase();

      if (playerRole === 'host') {
        socket.join(code);
        if (activeTictactoeRooms[code]) {
          activeTictactoeRooms[code].hostId = socket.id; // Re-sync socket ID
          namespace.to(code).emit('roomUpdate', activeTictactoeRooms[code]);
        }
      } else if (playerRole === 'guest') {
        if (activeTictactoeRooms[code]) {
          socket.join(code);
          
          if (activeTictactoeRooms[code].status === 'waiting') {
            activeTictactoeRooms[code].status = 'playing';
            activeTictactoeRooms[code].guestName = playerName || 'Anonymous';
            activeTictactoeRooms[code].guestId = socket.id;
          }
          namespace.to(code).emit('roomUpdate', activeTictactoeRooms[code]);
        } else {
          socket.emit('roomNotFound');
        }
      }
    });

    // 🤖 The host would rather play the computer than wait for someone to join
    socket.on('play_computer', ({ roomCode } = {}) => {
      const code = roomCode?.trim().toUpperCase();
      const room = code && activeTictactoeRooms[code];
      if (!room || room.hostId !== socket.id || room.status !== 'waiting') return;
      room.status = 'playing';
      room.guestName = pickBotName([room.hostName]);
      room.guestId = `bot-${code}`;
      room.guestIsBot = true;
      room.board = Array(9).fill('');
      room.isNext = true;
      namespace.to(code).emit('roomUpdate', room);
    });

    // 3. Gameplay Listeners
    socket.on('makeMove', ({ roomCode, board, isNext }) => {
      const code = roomCode?.trim().toUpperCase();
      if (code && activeTictactoeRooms[code]) {
        const room = activeTictactoeRooms[code];
        // Against the computer, only the host's own X moves come from a phone
        if (room.guestIsBot && (socket.id !== room.hostId || !room.isNext)) return;
        room.board = board;
        room.isNext = isNext;
        namespace.to(code).emit('roomUpdate', room);
        botTurn(code, room);
      }
    });

    socket.on('resetMatch', ({ roomCode }) => {
      const code = roomCode?.trim().toUpperCase();
      if (code && activeTictactoeRooms[code]) {
        activeTictactoeRooms[code].board = Array(9).fill('');
        activeTictactoeRooms[code].isNext = true;
        namespace.to(code).emit('roomUpdate', activeTictactoeRooms[code]);
      }
    });

    socket.on('leaveRoom', ({ roomCode, playerName }) => {
        const code = roomCode?.trim().toUpperCase();
        console.log(`SERVER: Received leaveRoom for code [${code}] from [${playerName}]`);

        if (code && activeTictactoeRooms[code]) {
            console.log(`SERVER: Emitting playerLeft to room channel [${code}]`);
            
            // Broadcasts to all sockets in 'code' EXCEPT the leaver
            socket.to(code).emit('playerLeft', { playerName: playerName || 'Your opponent' });
            
            delete activeTictactoeRooms[code];
        } else {
            console.warn(`SERVER: Could not find room [${code}] to clean up on leave.`);
        }
        
        if (code) socket.leave(code);
    });

    // 5. Disconnection / Tab Closed Handler
    socket.on('disconnect', () => {
      for (const roomCode in activeTictactoeRooms) {
        const room = activeTictactoeRooms[roomCode];
        if (room.hostId === socket.id || room.guestId === socket.id) {
          const leaverName = room.hostId === socket.id ? room.hostName : room.guestName;
          
          // Notify remaining player that opponent disconnected
          socket.to(roomCode).emit('playerLeft', { playerName: leaverName });
          delete activeTictactoeRooms[roomCode];
          break;
        }
      }
    });
  });
}