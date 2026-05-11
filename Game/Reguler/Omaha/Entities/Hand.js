var Sys = require('../../../../Boot/Sys');

class Hand {
  constructor(player, board) {
    if (board.length === 6) {
      board.pop();
    }
    this.player = player;
    this.board = board;
    this.cards = [...player, ...board];
  }
}
module.exports = Hand
