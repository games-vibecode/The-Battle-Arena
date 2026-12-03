paintLocal();
(async () => {
  const sala = await netAvailable();
  const ok = !!sala;
  $('#lanOff').hidden = ok;
  $('#lanOn').hidden = !ok;
  if (ok) {
    $('#lanPassWrap').hidden = !sala.senha;
    $('#lanName').value = store.get('coroas-name') || LS.get('coroas-name') || '';
    $('#tabLan').click();
  }
})();
resize();
requestAnimationFrame(loop);
