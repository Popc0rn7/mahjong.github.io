import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import './Lobby.css';

function Lobby() {
  const [rooms, setRooms] = useState([]);
  const [playerName] = useState(localStorage.getItem('playerName') || '玩家');
  const navigate = useNavigate();
  const { socket, connected } = useSocket();

  useEffect(() => {
    if (!socket) return;

    // 获取房间列表
    socket.on('roomListUpdate', (roomList) => {
      setRooms(roomList);
    });

    // 请求初始房间列表
    fetch('http://localhost:3000/api/rooms')
      .then(res => res.json())
      .then(data => setRooms(data.rooms))
      .catch(err => console.error('获取房间列表失败:', err));

    return () => {
      socket.off('roomListUpdate');
    };
  }, [socket]);

  const handleCreateRoom = () => {
    if (!socket) return;

    socket.emit('createRoom', { playerName }, (response) => {
      if (response.success) {
        navigate(`/room/${response.room.id}`);
      } else {
        alert('创建房间失败: ' + response.error);
      }
    });
  };

  const handleJoinRoom = (roomId) => {
    if (!socket) return;

    socket.emit('joinRoom', { roomId, playerName }, (response) => {
      if (response.success) {
        navigate(`/room/${roomId}`);
      } else {
        alert('加入房间失败: ' + response.error);
      }
    });
  };

  const handleBack = () => {
    navigate('/');
  };

  return (
    <div className="lobby">
      <div className="lobby-container">
        <header className="lobby-header">
          <button className="back-button" onClick={handleBack}>
            ← 返回
          </button>
          <h1>游戏大厅</h1>
          <div className="player-info">
            👤 {playerName}
          </div>
        </header>

        <div className="lobby-content">
          <div className="lobby-actions">
            <button 
              className="create-room-button"
              onClick={handleCreateRoom}
              disabled={!connected}
            >
              ➕ 创建房间
            </button>
          </div>

          <div className="rooms-section">
            <h2>房间列表 ({rooms.length})</h2>
            {!connected && (
              <div className="status-message">连接服务器中...</div>
            )}
            {connected && rooms.length === 0 && (
              <div className="empty-message">
                <p>暂无房间</p>
                <p className="hint">点击上方按钮创建第一个房间吧！</p>
              </div>
            )}
            <div className="rooms-grid">
              {rooms.map(room => (
                <div key={room.id} className="room-card">
                  <div className="room-header">
                    <span className="room-title">房间 #{room.id.slice(0, 8)}</span>
                    <span className="room-status">
                      {room.currentPlayers}/{room.maxPlayers}
                    </span>
                  </div>
                  <div className="room-players">
                    {room.players.map(player => (
                      <div key={player.id} className="player-tag">
                        {player.isHost && '👑 '}
                        {player.name}
                        {player.ready && ' ✓'}
                      </div>
                    ))}
                  </div>
                  <button
                    className="join-button"
                    onClick={() => handleJoinRoom(room.id)}
                    disabled={room.currentPlayers >= room.maxPlayers}
                  >
                    {room.currentPlayers >= room.maxPlayers ? '房间已满' : '加入房间'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Lobby;

