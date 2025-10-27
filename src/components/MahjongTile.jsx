import './MahjongTile.css';

function MahjongTile({ tile, size = 'medium', onClick }) {
  if (!tile) return null;

  const getTileDisplay = () => {
    if (tile.suit === '万') {
      return `${tile.value}万`;
    } else if (tile.suit === '条') {
      return `${tile.value}条`;
    } else if (tile.suit === '筒') {
      return `${tile.value}筒`;
    } else if (tile.suit === '风') {
      return tile.value;
    } else if (tile.suit === '箭') {
      return tile.value;
    }
    return '?';
  };

  const getTileColor = () => {
    if (tile.suit === '万') return 'wan';
    if (tile.suit === '条') return 'tiao';
    if (tile.suit === '筒') return 'tong';
    if (tile.suit === '风') return 'feng';
    if (tile.suit === '箭') return 'jian';
    return 'default';
  };

  return (
    <div 
      className={`mahjong-tile ${size} ${getTileColor()}`}
      onClick={onClick}
    >
      <span className="tile-content">{getTileDisplay()}</span>
    </div>
  );
}

export default MahjongTile;

