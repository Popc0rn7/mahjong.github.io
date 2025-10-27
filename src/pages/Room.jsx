import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import './Room.css';

function Room() {
  const { roomId } = useParams();
  const [room, setRoom] = useState(null);
  const [playerName] = useState(localStorage.getItem('playerName') || '玩家');
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const navigate = useNavigate();
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;

    // 监听房间更新
    socket.on('roomUpdate', (updatedRoom) => {
      setRoom(updatedRoom);
    });

    // 监听玩家加入
    socket.on('playerJoined', ({ room: updatedRoom, message }) => {
      setRoom(updatedRoom);
      setMessages(prev => [...prev, { type: 'system', text: message }]);
    });

    // 监听玩家离开
    socket.on('playerLeft', ({ room: updatedRoom, playerName: leftPlayerName }) => {
      if (updatedRoom) {
        setRoom(updatedRoom);
        setMessages(prev => [...prev, { 
          type: 'system', 
          text: `${leftPlayerName} 离开了房间` 
        }]);
      }
    });

    // 监听玩家断开连接
    socket.on('playerDisconnected', ({ room: updatedRoom, playerName: disconnectedPlayerName }) => {
      if (updatedRoom) {
        setRoom(updatedRoom);
        setMessages(prev => [...prev, { 
          type: 'system', 
          text: `${disconnectedPlayerName} 断开了连接` 
        }]);
      } else {
        // 房间被删除，返回大厅
        navigate('/lobby');
      }
    });

    // 监听游戏开始
    socket.on('gameStart', (gameState) => {
      navigate(`/game/${roomId}`, { state: { gameState } });
    });

    // 监听聊天消息
    socket.on('chatMessage', ({ playerId, message, timestamp }) => {
      const player = room?.players.find(p => p.id === playerId);
      setMessages(prev => [...prev, {
        type: 'chat',
        playerName: player?.name || '未知玩家',
        text: message,
        timestamp
      }]);
    });

    return () => {
      socket.off('roomUpdate');
      socket.off('playerJoined');
      socket.off('playerLeft');
      socket.off('playerDisconnected');
      socket.off('gameStart');
      socket.off('chatMessage');
    };
  }, [socket, roomId, navigate, room?.players]);

  const handleReady = () => {
    if (!socket) return;

    socket.emit('playerReady', { roomId }, (response) => {
      if (!response.success) {
        alert('准备失败: ' + response.error);
      }
    });
  };

  const handleLeaveRoom = () => {
    if (!socket) return;

    socket.emit('leaveRoom', { roomId });
    navigate('/lobby');
  };

  const handleSendMessage = () => {
    if (!socket || !inputMessage.trim()) return;

    socket.emit('chatMessage', {
      roomId,
      message: inputMessage.trim()
    });

    setInputMessage('');
  };

  const isCurrentPlayerReady = () => {
    if (!room || !socket) return false;
    const currentPlayer = room.players.find(p => p.id === socket.id);
    return currentPlayer?.ready || false;
  };

  if (!room) {
    return (
      <div className="room loading">
        <div className="loading-message">加载房间信息...</div>
      </div>
    );
  }

  return (
    <div className="room">
      <div className="room-container">
        <header className="room-header">
          <button className="back-button" onClick={handleLeaveRoom}>
            ← 离开房间
          </button>
          <h1>房间 #{roomId.slice(0, 8)}</h1>
          <div className="room-status-badge">
            等待中 ({room.currentPlayers}/{room.maxPlayers})
          </div>
        </header>

        <div className="room-content">
          <div className="players-section">
            <h2>玩家列表</h2>
            <div className="players-grid">
              {Array.from({ length: 4 }).map((_, index) => {
                const player = room.players[index];
                const positions = ['东', '南', '西', '北'];
                
                return (
                  <div 
                    key={index} 
                    className={`player-slot ${player ? 'occupied' : 'empty'}`}
                  >
                    <div className="position-label">{positions[index]}</div>
                    {player ? (
                      <>
                        <div className="player-name">
                          {player.isHost && '👑 '}
                          {player.name}
                          {player.id === socket.id && ' (你)'}
                        </div>
                        <div className={`ready-status ${player.ready ? 'ready' : ''}`}>
                          {player.ready ? '✓ 已准备' : '未准备'}
                        </div>
                      </>
                    ) : (
                      <div className="empty-slot-text">等待玩家...</div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="room-actions">
              <button
                className={`ready-button ${isCurrentPlayerReady() ? 'ready' : ''}`}
                onClick={handleReady}
                disabled={isCurrentPlayerReady()}
              >
                {isCurrentPlayerReady() ? '✓ 已准备' : '准备'}
              </button>
            </div>

            {room.allPlayersReady && (
              <div className="start-message">
                所有玩家已准备，游戏即将开始...
              </div>
            )}
          </div>

          <div className="chat-section">
            <h2>聊天室</h2>
            <div className="chat-messages">
              {messages.map((msg, index) => (
                <div key={index} className={`message ${msg.type}`}>
                  {msg.type === 'system' ? (
                    <span className="system-text">{msg.text}</span>
                  ) : (
                    <>
                      <span className="message-author">{msg.playerName}:</span>
                      <span className="message-text">{msg.text}</span>
                    </>
                  )}
                </div>
              ))}
            </div>
            <div className="chat-input">
              <input
                type="text"
                placeholder="输入消息..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                maxLength={100}
              />
              <button onClick={handleSendMessage}>发送</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Room;

