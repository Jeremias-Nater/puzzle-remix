// The windows in which players wish for a game or say what they think: after every 500th level won, in this order, then again from
// the start. They go before a question to share the game (asks.js) that is due at the same win. Number 0 is the one in the settings.
// Always a question and a field to write in, nothing to tick: that is how the owner wants it.
// No screen in here, so tools/test.mjs can check it. The Worker of the statistics (stats/) reads the texts from here too.
// id: goes into the stored messages, so it stays with its text for good: new text, new id. The three texts: question, line below it, hint in the field
export const EACH = 500, LONG = 300; // LONG: characters of a text
export const wishDue = n => n > 0 && n % EACH === 0;
export const wishAt = n => { const l = WISHES.filter(w => w.id); return l[(Math.max(1, Math.round(n / EACH)) - 1) % l.length] };
export const WISHES = [
  {id: 0, en: ['What’s on your mind?', 'It goes straight to the people who make this game.', 'A wish, an idea, something that annoys you or is broken …'], de: ['Was möchtest du uns sagen?', 'Es geht direkt an die, die das Spiel machen.', 'Ein Wunsch, eine Idee, etwas, das nervt oder kaputt ist …']},
  {id: 1, en: ['Which game should come next?', 'You’ve won {n} levels, so you get a say.', 'Name it or describe it'], de: ['Welches Spiel soll als Nächstes kommen?', 'Du hast {n} Level geschafft, also bestimmst du mit.', 'Name oder kurz beschreiben']},
  {id: 2, en: ['What annoys you here?', 'Be honest. That’s how it gets better.', 'What annoys me is …'], de: ['Was nervt dich hier?', 'Sei ehrlich. Nur so wird es besser.', 'Mich nervt …']},
  {id: 3, en: ['Which game is your favourite?', 'We’ll make more of what you love.', 'Which one, and what makes it so good?'], de: ['Welches ist dein Lieblingsspiel?', 'Von dem, was du liebst, machen wir mehr.', 'Welches, und was ist daran so gut?']},
  {id: 4, en: ['Seen a great game somewhere?', 'Tell us its name, and maybe it moves into your tower.', 'Name of the game'], de: ['Irgendwo ein tolles Spiel gesehen?', 'Verrat uns den Namen, vielleicht zieht es in deinen Turm ein.', 'Name des Spiels']},
  {id: 5, en: ['How hard are the levels for you?', 'Your answer helps us get them right.', 'Too easy, too hard? In which game?'], de: ['Wie schwer sind die Level für dich?', 'Deine Antwort hilft uns, sie besser abzustimmen.', 'Zu leicht, zu schwer? In welchem Spiel?']},
  {id: 6, en: ['What does your tower need?', 'Tell us what you’d like to see in it.', 'Pets, a roof garden, something else …'], de: ['Was fehlt deinem Turm?', 'Schreib uns, was du gern darin sehen würdest.', 'Haustiere, ein Dachgarten, etwas anderes …']},
  {id: 7, en: ['Which game needs work most?', 'You know them all by now. Which one do you enjoy least?', 'Which one, and what would make it better?'], de: ['Welches Spiel müssen wir verbessern?', 'Du kennst sie jetzt alle. Welches macht dir am wenigsten Spass?', 'Welches, und was würde es besser machen?']},
  {id: 8, en: ['If you could change one thing?', 'Big or small. {n} levels in, you know best.', 'I’d change …'], de: ['Wenn du eine Sache ändern könntest?', 'Gross oder klein. Nach {n} Leveln weisst du es am besten.', 'Ich würde …']},
];
