// Export all games commands

const lengkapiKalimat = require('./lengkapi-kalimat');
const tekaTeki = require('./teka-teki');
const tebakKalimat = require('./tebak-kalimat');
const cakLontong = require('./cak-lontong');
const leaderboard = require('./leaderboard');

const commands = [
  lengkapiKalimat,
  tekaTeki,
  tebakKalimat,
  cakLontong,
  leaderboard
];

module.exports = commands;
