function checkTasks(p) {
  const P = G.players[p];
  if (!P || !P.alive) return;
  for (const k in TASKS) {
    if (P.tasks.includes(k)) continue;
    if (TASKS[k].ok(p)) {
      P.tasks.push(k);
      P.mons.push(k);
      note(
        p,
        'Tarefa cumprida: ' +
          TASKS[k].n +
          '. Você pode erguer o monumento ' +
          TASKS[k].m +
          ' num campo livre do seu território.'
      );
    }
  }
}
