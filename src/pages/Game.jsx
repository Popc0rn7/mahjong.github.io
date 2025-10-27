import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import MahjongTile from '../components/MahjongTile';
import './Game.css';

function Game() {
  const { roomId } = useParams();
  const location = useLocation();
  const [gameState, setGameState] = useState(location.state?.gameState || null);
  const [selectedTile, setSelectedTile] = useState(null);
  const navigate = useNavigate();
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;

    // 监听游戏状态更新
    socket.on('gameUpdate', (update) => {
      setGameState(update.gameState);
    });

    return () => {
      socket.off('gameUpdate');
    };
  }, [socket]);

  const getCurrentPlayer = () => {
    if (!gameState || !socket) return null;
    return gameState.players.find(p => p.id === socket.id);
  };

  const handleTileClick = (tile) => {
    const currentPlayer = getCurrentPlayer();
    if (!currentPlayer || !currentPlayer.isCurrentPlayer) return;

    setSelectedTile(tile);
  };

  const handleDiscard = () => {
    if (!socket || !selectedTile) return;

    socket.emit('gameAction', {
      roomId,
      action: {
        type: 'discard',
        tileId: selectedTile.id
      }
    }, (response) => {
      if (response.success) {
        setSelectedTile(null);
      } else {
        alert('操作失败: ' + response.error);
      }
    });
  };

  const handleDraw = () => {
    if (!socket) return;

    socket.emit('gameAction', {
      roomId,
      action: { type: 'draw' }
    }, (response) => {
      if (!response.success) {
        alert('摸牌失败: ' + response.error);
      }
    });
  };

  const handleHu = () => {
    if (!socket) return;

    socket.emit('gameAction', {
      roomId,
      action: { type: 'hu' }
    }, (response) => {
      if (!response.success) {
        alert('胡牌失败: ' + response.error);
      }
    });
  };

  const handleLeaveGame = () => {
    if (confirm('确定要离开游戏吗？')) {
      navigate('/lobby');
    }
  };

  if (!gameState) {
    return (
      <div className="game loading">
        <div className="loading-message">加载游戏中...</div>
      </div>
    );
  }

  const currentPlayer = getCurrentPlayer();
  const isMyTurn = currentPlayer?.isCurrentPlayer;
  const positions = ['东', '南', '西', '北'];

  return (
    <div className="game">
      <div className="game-container">
        <header className="game-header">
          <button className="leave-button" onClick={handleLeaveGame}>
            ← 离开
          </button>
          <div className="game-info">
            <span className="wind-indicator">圈风: {gameState.roundWind}</span>
            <span className="tiles-remaining">剩余: {gameState.remainingTiles}张</span>
          </div>
        </header>

        <div className="game-board">
          {/* 其他玩家 */}
          <div className="other-players">
            {gameState.players
              .filter(p => p.id !== socket.id)
              .map((player, index) => (
                <div 
                  key={player.id} 
                  className={`other-player ${player.isCurrentPlayer ? 'active' : ''}`}
                >
                  <div className="player-info-compact">
                    <span className="player-position">{positions[player.position]}</span>
                    <span className="player-name-compact">{player.name}</span>
                    {player.isCurrentPlayer && <span className="turn-indicator">🎯</span>}
                  </div>
                  <div className="player-tiles-back">
                    {Array.from({ length: player.handCount }).map((_, i) => (
                      <div key={i} className="tile-back">🀫</div>
                    ))}
                  </div>
                  {player.discarded.length > 0 && (
                    <div className="discarded-tiles-compact">
                      {player.discarded.slice(-6).map((tile, i) => (
                        <MahjongTile key={i} tile={tile} size="small" />
                      ))}
                    </div>
                  )}
                </div>
              ))}
          </div>

          {/* 中央区域 - 当前牌 */}
          <div className="center-area">
            {gameState.currentTile && (
              <div className="current-tile-display">
                <p className="current-tile-label">当前打出</p>
                <MahjongTile tile={gameState.currentTile} size="large" />
              </div>
            )}
          </div>

          {/* 当前玩家手牌 */}
          {currentPlayer && (
            <div className="current-player-area">
              <div className="player-header">
                <div className="player-info-current">
                  <span className="player-position-badge">{positions[currentPlayer.position]}</span>
                  <span className="player-name-current">{currentPlayer.name}</span>
                  {isMyTurn && <span className="your-turn-badge">你的回合</span>}
                </div>
                <div className="player-score">分数: {currentPlayer.score}</div>
              </div>

              {/* 打出的牌 */}
              {currentPlayer.discarded.length > 0 && (
                <div className="discarded-section">
                  <p className="section-label">已打出</p>
                  <div className="discarded-tiles">
                    {currentPlayer.discarded.map((tile, i) => (
                      <MahjongTile key={i} tile={tile} size="small" />
                    ))}
                  </div>
                </div>
              )}

              {/* 手牌 */}
              <div className="hand-section">
                <p className="section-label">手牌</p>
                <div className="hand-tiles">
                  {currentPlayer.hand.map((tile, i) => (
                    <div
                      key={tile.id}
                      className={`tile-wrapper ${selectedTile?.id === tile.id ? 'selected' : ''}`}
                      onClick={() => handleTileClick(tile)}
                    >
                      <MahjongTile tile={tile} size="medium" />
                    </div>
                  ))}
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="game-actions">
                {isMyTurn ? (
                  <>
                    {currentPlayer.hand.length < 14 && (
                      <button className="action-button draw" onClick={handleDraw}>
                        摸牌
                      </button>
                    )}
                    <button 
                      className="action-button discard" 
                      onClick={handleDiscard}
                      disabled={!selectedTile}
                    >
                      打牌
                    </button>
                    <button className="action-button hu" onClick={handleHu}>
                      胡牌
                    </button>
                  </>
                ) : (
                  <div className="waiting-message">等待其他玩家...</div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 游戏结束 */}
        {gameState.gameOver && (
          <div className="game-over-overlay">
            <div className="game-over-modal">
              <h2>🎉 游戏结束</h2>
              {gameState.winner !== null && (
                <p className="winner-message">
                  {gameState.players[gameState.winner].name} 胡牌了！
                </p>
              )}
              <button onClick={() => navigate('/lobby')}>返回大厅</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Game;

