// Export semua owner commands

import respond from './respond/index.js';
import clear from './clear/index.js';
import restart from './restart/index.js';
import reload from './reload/index.js';
import addowner from './addowner.js';
import delowner from './delowner.js';
import setmenuimg from './setmenuimg.js';
import listowner from './listowner.js';
import testbutton from './testbutton/index.js';
import testcrm from './testcrm/index.js';
import diagnostic from './diagnostic/index.js';
import evalCmd from './eval.js';
import update from './update.js';

const commands = [
  respond,
  clear,
  restart,
  reload,
  addowner,
  delowner,
  setmenuimg,
  listowner,
  testbutton,
  testcrm,
  diagnostic,
  evalCmd,
  update
];

export default commands;
