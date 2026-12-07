const ctx = $('Montar contexto').first().json;
let out = String($input.first().json.output || '');
const setores = { ADM: 'Administrativo', COM: 'Comercial', RES: 'Restaurante', BAR: 'Bar', MAN: 'Manutenção e Logística', GOV: 'Governança', REC: 'Recepção e Lazer', AMB: 'Meio Ambiente e Monitoria', MAR: 'Marinharia', CAR: 'Carregamento', VIG: 'Vigilância' };
const m = out.match(/\[\[RESOLVER:([A-Za-z]{3}-\d{2,3})\|([^\]]{1,60})\]\]/);
const n = out.match(/\[\[NOVA:([A-Za-z]{3})\|([^|\]]{1,12})\|([^|\]]{0,40})\|([^|\]]{3,500})\|([^|\]]{0,80})\]\]/);
out = out.replace(/\[\[(RESOLVER|NOVA):[^\]]*\]\]/g, '').trim();
let acao = null;
if (m) {
  const cod = m[1].toUpperCase();
  const nome = m[2].trim();
  const pref = cod.slice(0, 3);
  const l = ctx.linhas[cod];
  if (!l) {
    out = out + '\n\nNão encontrei a tarefa ' + cod + ' na planilha, então nada foi marcado.';
  } else if (ctx.prefixos.indexOf(pref) === -1) {
    out = 'A tarefa ' + cod + ' não é do seu setor, então não posso marcar. Quem marca é o setor responsável ou a coordenação.';
  } else if (String(l.status).toLowerCase() === 'resolvido') {
    out = 'A tarefa ' + cod + ' já está marcada como resolvida.';
  } else {
    const quando = $now.setZone('America/Sao_Paulo').toFormat('dd/MM HH:mm');
    acao = { tipo: 'resolver', codigo: cod, quando: quando, por: nome + ' (' + ctx.rotulo + ')' };
    out = (out ? out + '\n\n' : '') + 'Marquei ' + cod + ' como resolvida na planilha.';
  }
} else if (n) {
  const pref = n[1].toUpperCase();
  if (!setores[pref]) {
    out = out + '\n\nNão reconheci o setor, então a tarefa não foi incluída.';
  } else if (ctx.prefixos.indexOf(pref) === -1) {
    out = 'Você só pode incluir tarefas do seu setor. Para outro setor, peça para a coordenação.';
  } else {
    let max = 0;
    Object.keys(ctx.linhas).forEach(function (c) {
      if (c.indexOf(pref + '-') === 0) { const k = parseInt(c.slice(4), 10); if (k > max) max = k; }
    });
    const cod = pref + '-' + String(max + 1).padStart(2, '0');
    const data = n[2].trim();
    let dia = '[confirmar]';
    const dm = data.match(/^(\d{1,2})\/(\d{1,2})$/);
    let dataFmt = data;
    if (dm) {
      const mes = parseInt(dm[2], 10);
      const ano = mes < 6 ? 2027 : 2026;
      const dt = DateTime.fromObject({ year: ano, month: mes, day: parseInt(dm[1], 10) });
      if (dt.isValid) { dia = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][dt.weekday - 1]; dataFmt = dt.toFormat('dd/MM'); }
    }
    acao = { tipo: 'nova', codigo: cod, data: dataFmt, dia: dia, horario: n[3].trim() || '[confirmar]', tarefa: n[4].trim(), setor: setores[pref], local: n[5].trim(), origem: 'Chat: ' + ctx.rotulo };
    out = (out ? out + '\n\n' : '') + 'Incluí a tarefa ' + cod + ' na planilha (' + dataFmt + ', ' + acao.horario + ').';
  }
}
return [{ json: { resposta: out || 'Não consegui responder agora. Tente de novo.', tipo: acao ? acao.tipo : 'nenhuma', acao: acao } }];
