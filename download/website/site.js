// Website version only. Lets the game save files the way any web page does. There are no keys here and nothing else is connected.
window.claude = {use: async what => { if (what !== 'downloads') return null;
  return {save: async ({filename, data}) => { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data], {type: 'application/json'})); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }}; }};
