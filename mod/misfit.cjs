// After an update of the game the mod may not fit any more. The game then starts without it, and this window still offers the way to a version that fits.
const newer = require('./update.cjs').newer;
const BUTTONS = ['Update the mod', 'Play without the mod'];

module.exports = async ({ dialog, up, game, why, host }) => {
  // it belongs to the game's window, or it could lie unseen behind it
  const over = [await host()].filter(Boolean);
  const ask = (message, detail, buttons) =>
    dialog.showMessageBox(...over, {
      type: 'info',
      title: 'Better Nachtbahn',
      message,
      detail,
      buttons,
      defaultId: 0,
      cancelId: buttons.length - 1,
      noLink: true,
    });
  let message = `The mod does not fit NACHTBAHN ${game}.`,
    detail = `The game runs without the mod for now. “Update the mod” looks for a version that fits. If there is one, the game closes, the mod is installed and the game opens again.\n\n${why}`;
  if (up.get().state == 'broken') message = 'The mod could not be updated. The game runs without it for now.';
  for (;;) {
    if ((await ask(message, detail, BUTTONS)).response != 0) return 'without';
    const s = await up.look(true);
    if (s.state == 'none' || (s.state == 'found' && newer(game, s.needs))) {
      await ask(
        `There is no version of the mod for NACHTBAHN ${game} yet.`,
        'You will be asked again the next time the game starts.',
        ['OK'],
      );
      return 'none yet';
    }
    if (s.state == 'game') {
      await ask(`The newest mod needs NACHTBAHN ${s.needs}.`, 'Update the game first, then the mod.', ['OK']);
      return 'game first';
    }
    if (s.state == 'found' && (await up.go()).state == 'loading') return 'updating';
    message = s.state == 'found' ? 'The mod could not be updated.' : 'No answer from GitHub.';
    detail = 'Check your internet connection and try again.';
  }
};
