// Skraca skrypty dla use_figma: agent przepisuje kod znak po znaku, więc komentarze i wcięcia to czysty koszt.
// Usuwa tylko całe linie komentarzy, puste linie i wcięcia. Komentarz na końcu linii z kodem zostaje.
export function compactScript(src) {
  return src
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//') && !l.startsWith('/*'))
    .join('\n');
}
