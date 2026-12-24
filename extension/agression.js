// Une agression : après le vrai clic du joueur, le jeu affiche une notification. On la reconnaît à l'écran, et seul le mot « rien », « blesse » ou « tombe »
// part vers la ville 3D, avec le numéro du citoyen. Aucune requête, rien d'intercepté, rien de gardé ; un message que l'on ne reconnaît pas en entier ne montre rien.
globalThis.portail3dAgression = (dit, ici) => {
  // Les phrases du jeu (français, anglais, espagnol, allemand), telles que dans ses fichiers de traduction
  const RIEN = [
      "De toutes vos forces, vous attaquez {citizen} ! Vous échangez des coups pendant un certain temps, jusqu’à ce que vous vous sépariez enfin, en grande partie indemnes.",
      "You violently attacked {citizen}! You exchange blows for a while, until you finally separate from each other mostly unharmed. The citizens have all been told...",
      "¡Con todas tus fuerzas atacas a {citizen}! Por unos minutos ambos entran en una lucha, pero terminan agotados y lo abandonan, ambos quedan ilesos.",
      "Mit aller Gewalt greifst du {citizen} an! Ihr tauscht für eine Weile Schläge aus, bis ihr euch schließlich größtenteils unverletzt voneinander trennt."],
    BLESSE = [
      "Vous avez violemment attaqué {citizen} ! La bagarre a rapidement dégénéré et vous avez fini par blesser gravement ce citoyen !",
      "You violently attacked {citizen}! The fight degenerated rapidly and resulted in you seriously wounding the other citizen! The citizens have all been told...",
      "¡Has atacado violentamente a {citizen}! La pelea fue tan brutal que heriste gravemente a ese pobre tipo!",
      "Mit aller Gewalt greifst du {citizen} an! Du hast den Überraschungsmoment auf deiner Seite und am Ende trägt {citizen} eine schwere Verletzung davon."],
    SUITE = [
      "Contre toute attente, {citizen} s’effondre dans un gargouillis immonde, les yeux révulsés… Son corps se décompose littéralement par endroits et une odeur de putréfaction emplit l’air ! L’horrible vérité vous saute alors au visage : {citizen} était une goule !! Toute la ville a été mise au courant.",
      "Unexpectedly, {citizen} collapsed with an ungodly gurgle, their eyes rolling back in their head... Their body is literally decomposing in places, and the smell of death fills the air! The horrible truth slaps you in the face: {citizen} was a Ghoul!",
      "De repente, {citizen} se derrumba, sus ojos se ponen en blanco y, con un horrible gorgoteo, todo su cuerpo se disuelve ante tus ojos, ¡dejando atrás solo el pestilente olor a muerte y descomposición! Ya no hay ninguna duda: ¡¡{citizen} era un mutante!! El pueblo ha sido informado.",
      "Plötzlich sackt {citizen} in sich zusammen, seine Augen drehen sich nach hinten, und mit einem schauerhaften Gurgeln löst sich sein ganzer Körper vor deinen Augen auf und hinterlässt nur den üblen Geruch von Tod und Verwesung! Es gibt keinen Zweifel mehr: {citizen} war ein Ghul!!"];
  const plat = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), forme = (t) => t.split('{citizen}').map(plat).join('.*?'), tout = (t) => new RegExp('^' + t + '$', 'u');
  const LUS = [...SUITE.map((t, i) => [tout(forme(BLESSE[i]) + forme(t)), 'tombe']), ...BLESSE.map((t) => [tout(forme(t)), 'blesse']), ...RIEN.map((t) => [tout(forme(t)), 'rien'])];
  const reconnait = (t) => { const p = plat(t); return LUS.find(([r]) => r.test(p))?.[1] || null; };
  let attend = null; const guet = new MutationObserver((L) => { for (const m of L) for (const n of m.addedNodes) { if (n.nodeType !== 1 && n.nodeType !== 3) continue; const M = document.querySelector('#modal-backdrop #modal-content'), t = M?.contains(m.target) ? M.textContent : n.textContent; if (n.classList?.contains('error')) continue; const issue = attend && Date.now() - attend.t < 90000 && reconnait(t || ''); if (issue) { const { visite } = attend; oublie(); return dit({ quoi: 'agression', issue, visite }); } } if (attend && Date.now() - attend.t > 90000) oublie(); });
  const oublie = () => { attend = null; guet.disconnect(); };
  // Le clic est celui du joueur, sur le bouton du jeu : on note seulement qui est visé. En ville, c'est la page ouverte ; dehors, le bouton le dit
  document.addEventListener('click', (e) => { const b = e.isTrusted && e.target.closest?.('[x-attack-citizen]'); if (!b || b.disabled) return; const visite = parseInt((b.getAttribute('x-attack-citizen').match(/attack_citizen\/(\d+)/) || ici().match(/^town\/visit\/(\d+)/) || [])[1], 10); oublie(); if (!visite) return; attend = { visite, t: Date.now() }; for (const q of ['#notifications', '#modal-backdrop #modal-content']) { const n = document.querySelector(q); if (n) guet.observe(n, { childList: true }); } }, true);
  return { reconnait };
};
