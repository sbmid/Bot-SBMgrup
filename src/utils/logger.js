/**
 * Colorful logger utility
 */

// ANSI color codes
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

function colorize(text, color) {
  return colors[color] + text + colors.reset;
}

function getTimestamp() {
  const now = new Date();
  const time = now.toLocaleTimeString('id-ID', { hour12: false });
  return colorize(`[${time}]`, 'dim');
}

export function info(message, ...args) {
  console.log(getTimestamp(), colorize('ℹ INFO:', 'cyan'), message, ...args);
}

export function success(message, ...args) {
  console.log(getTimestamp(), colorize('✓ SUCCESS:', 'green'), message, ...args);
}

export function warn(message, ...args) {
  console.warn(getTimestamp(), colorize('⚠ WARNING:', 'yellow'), message, ...args);
}

export function error(message, ...args) {
  console.error(getTimestamp(), colorize('✗ ERROR:', 'red'), message, ...args);
}

export function debug(message, ...args) {
  if (process.env.DEBUG === 'true') {
    console.log(getTimestamp(), colorize('⚙ DEBUG:', 'magenta'), message, ...args);
  }
}

export function command(user, cmd, chat) {
  console.log(
    getTimestamp(),
    colorize('📤 CMD:', 'blue'),
    colorize(cmd, 'bright'),
    colorize('from', 'dim'),
    colorize(user, 'yellow'),
    colorize('in', 'dim'),
    colorize(chat, 'cyan')
  );
}

export function game(type, answer) {
  console.log(
    getTimestamp(),
    colorize('🎮 GAME:', 'magenta'),
    colorize(type, 'bright'),
    colorize('| Answer:', 'dim'),
    colorize(answer, 'green')
  );
}

export { getTimestamp };

// Default export for convenience
export default {
  info,
  success,
  warn,
  error,
  debug,
  command,
  game,
  getTimestamp
};
