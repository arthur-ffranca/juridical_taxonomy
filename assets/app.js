// Ontologia Zellu: página estática, sem build. Dados em data/ontologia.json e depara_consulta.json.
(function () {
  "use strict";

  var ETAPAS = [
    { id: "inicio", nome: "Início", desc: "Distribuição e autuação: o processo acabou de entrar." },
    { id: "comunicacao", nome: "Comunicação", desc: "Citação, intimação e publicação: as partes são chamadas ou avisadas." },
    { id: "instrucao", nome: "Instrução", desc: "Audiências, perícias e provas." },
    { id: "decisao", nome: "Decisão", desc: "Decisões do juiz no meio do caminho, como liminares e tutelas." },
    { id: "julgamento", nome: "Julgamento", desc: "Sentença ou acórdão que julga o pedido." },
    { id: "recurso", nome: "Recurso", desc: "Recurso interposto, em processamento ou julgado." },
    { id: "transito_em_julgado", nome: "Trânsito em julgado", desc: "A decisão não admite mais recurso (CPC, arts. 502 e 513). Marco próprio entre recurso e cumprimento.", marco: true },
    { id: "cumprimento", nome: "Cumprimento", desc: "Execução e cumprimento da decisão: penhora, bloqueio, pagamento." },
    { id: "fim", nome: "Encerramento", desc: "Arquivamento e baixa definitiva." }
  ];
  var EXTRAS = [
    { id: "conhecimento", nome: "Em conhecimento", hachura: true,
      desc: "Vem da classe do processo, não do movimento: o processo está entre o início e o julgamento, sem ponto exato. Por isso não tem número na linha do tempo e aparece hachurado." },
    { id: "nao_classificado", nome: "Não classificado",
      desc: "Códigos que sozinhos não dizem em que etapa o processo está, como despacho de mero expediente, juntada ou conclusão. Despacho não muda a fase (CPC, arts. 203, §3º, e 1.001)." }
  ];
  var NOME_ETAPA = {};
  ETAPAS.concat(EXTRAS).forEach(function (e) { NOME_ETAPA[e.id] = e.nome; });
  var COMO = { "unanime": "3 de 3 modelos", "maioria 2de3": "2 de 3 modelos", "revisao conservadora": "revisão conservadora",
               "decisao 2026-12-12": "decisão de 12/12", "tres diferentes": "3 respostas diferentes" };

  var ONT = null, DP = null;
  var VERSAO = (document.currentScript && document.currentScript.src.split("?v=")[1]) || "";
  function comVersao(u) { return VERSAO ? u + "?v=" + VERSAO : u; }

  function el(tag, attrs, filhos) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "texto") n.textContent = attrs[k];
      else if (k === "classe") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (filhos || []).forEach(function (f) { if (f != null) n.appendChild(typeof f === "string" ? document.createTextNode(f) : f); });
    return n;
  }
  function qtd(n, um, varios) { return fmt(n) + " " + (n === 1 ? um : varios); }
  function fmt(n) { return Number(n).toLocaleString("pt-BR"); }
  function selo(conf) { return el("span", { classe: "selo " + (conf || ""), texto: conf || "—" }); }

  /* abas */
  function mostraAba() {
    var id = (location.hash || "#inicio").slice(1);
    if (!document.getElementById(id) || !document.getElementById(id).classList.contains("aba")) id = "inicio";
    document.querySelectorAll(".aba").forEach(function (s) { s.hidden = s.id !== id; });
    document.querySelectorAll(".abas a").forEach(function (a) {
      if (a.dataset.aba === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  window.addEventListener("hashchange", function () { mostraAba(); window.scrollTo(0, 0); });
  mostraAba();

  /* visão geral */
  function visaoGeral() {
    var porEtapa = contaPorEtapa();
    var comPosicao = ONT.codigos.length - (porEtapa.nao_classificado || 0);
    var nums = [
      [fmt(ONT.depara.tribunais), "tribunais cobertos"],
      [fmt(ONT.depara.conceitosCompartilhados), "movimentos em comum entre tribunais"],
      [fmt(comPosicao), "códigos que fixam uma etapa"],
      ["9", "etapas na linha do tempo"],
      [fmt(ONT.classes.contagem.conhecimento + ONT.classes.contagem.recurso + ONT.classes.contagem.cumprimento), "classes processuais com fase"]
    ];
    var alvo = document.getElementById("numeros");
    nums.forEach(function (x) { alvo.appendChild(el("div", { classe: "numero" }, [el("b", { texto: x[0] }), el("span", { texto: x[1] })])); });

    var regras = [
      ["Despacho não muda a fase", "Despacho e mero expediente não mudam a etapa do processo (CPC, arts. 203, §3º, e 1.001)."],
      ["Trânsito em julgado é marco próprio", "Fica entre recurso e cumprimento (CPC, arts. 502 e 513)."],
      ["Só o mesmo código é equivalência", "As pontes por semelhança de sentido entre códigos diferentes foram desligadas. Nome parecido não basta."],
      ["Classe é contexto", "A fase pela classe só entra quando o movimento não diz nada, e aparece como indicação."],
      ["Na dúvida, não classifica", "Código genérico não fixa posição: o processo fica como não classificado em vez de receber um palpite."]
    ];
    var r = document.getElementById("regras");
    regras.forEach(function (x) { r.appendChild(el("div", { classe: "regra" }, [el("strong", { texto: x[0] }), x[1]])); });
  }

  function contaPorEtapa() {
    var c = {};
    ONT.codigos.forEach(function (x) { c[x.etapa] = (c[x.etapa] || 0) + 1; });
    return c;
  }

  /* linha do tempo */
  function linhaDoTempo() {
    var porEtapa = contaPorEtapa(), trilho = document.getElementById("trilho"), extras = document.getElementById("extras");
    var botoes = [];
    ETAPAS.forEach(function (e, i) {
      var b = el("button", { classe: "etapa" + (e.marco ? " marco" : ""), role: "tab", "aria-selected": "false", "data-id": e.id }, [
        el("span", { classe: "bola", texto: String(i + 1) }),
        el("span", { classe: "nome", texto: e.nome }),
        el("span", { classe: "qtd", texto: qtd(porEtapa[e.id] || 0, "código", "códigos") })
      ]);
      trilho.appendChild(b); botoes.push(b);
    });
    EXTRAS.forEach(function (e) {
      var rot = e.id === "conhecimento" ? e.nome + " · " + ONT.classes.contagem.conhecimento + " classes" : e.nome + " · " + qtd(porEtapa[e.id] || 0, "código", "códigos");
      var b = el("button", { classe: "chip" + (e.hachura ? " hachura" : ""), role: "tab", "aria-selected": "false", "data-id": e.id, texto: rot });
      extras.appendChild(b); botoes.push(b);
    });
    botoes.forEach(function (b) {
      b.addEventListener("click", function () {
        botoes.forEach(function (o) { o.setAttribute("aria-selected", o === b ? "true" : "false"); });
        painelEtapa(b.dataset.id);
      });
    });
    botoes[0].click();
  }

  function painelEtapa(id) {
    var e = ETAPAS.concat(EXTRAS).filter(function (x) { return x.id === id; })[0];
    var p = document.getElementById("painel-etapa");
    p.textContent = "";
    p.appendChild(el("h3", { texto: e.nome }));
    p.appendChild(el("p", { texto: e.desc }));
    if (id === "conhecimento") {
      p.appendChild(el("p", { texto: "Veja a aba Classes para os ramos da árvore do CNJ que levam a esta fase." }));
      return;
    }
    var lista = ONT.codigos.filter(function (x) { return x.etapa === id; })
      .sort(function (a, b) { return (b.tribunais - a.tribunais) || (a.nome || "").localeCompare(b.nome || ""); });
    var tb = el("tbody");
    lista.forEach(function (x) {
      tb.appendChild(el("tr", null, [
        el("td", null, [el("code", { texto: x.codigo })]),
        el("td", null, [el("div", { texto: x.nome || "—" }), x.caminho ? el("small", { texto: x.caminho, style: "color:var(--texto-apagado)" }) : null]),
        el("td", { texto: x.tribunais ? String(x.tribunais) : "—" }),
        el("td", null, [selo(x.conf)]),
        el("td", { texto: COMO[x.como] || x.como || "—" })
      ]));
    });
    var t = el("table", { classe: "tabela" }, [
      el("thead", null, [el("tr", null, ["Código TPU", "Movimento", "Tribunais que usam", "Confiança", "Como foi decidido"].map(function (h) { return el("th", { texto: h }); }))]),
      tb
    ]);
    p.appendChild(el("div", { classe: "tabela-rolagem" }, [t]));
  }

  /* classes */
  function classes() {
    var c = ONT.classes.contagem, alvo = document.getElementById("classes-numeros");
    [["conhecimento", "Em conhecimento"], ["recurso", "Recurso"], ["cumprimento", "Cumprimento"]].forEach(function (x) {
      alvo.appendChild(el("div", { classe: "numero" }, [el("b", { texto: fmt(c[x[0]]) }), el("span", { texto: "classes → " + x[1] })]));
    });
    var tb = document.querySelector("#classes-ramos tbody");
    Object.keys(ONT.classes.ramos).forEach(function (k) {
      var r = ONT.classes.ramos[k];
      tb.appendChild(el("tr", null, [el("td", { texto: r.nome }), el("td", null, [el("span", { classe: "selo etapa-selo", texto: NOME_ETAPA[r.fase] || r.fase })])]));
    });
  }

  /* DE-PARA */
  var movPorTrib = {}, etapaPorCodigo = {}, conceitos = {};
  function preparaDepara() {
    Object.keys(DP.movimentos).forEach(function (t) {
      var m = {};
      (DP.movimentos[t] || []).forEach(function (it) { if (it.codigo != null) m[String(it.codigo)] = it; });
      movPorTrib[t] = m;
    });
    DP.conceitos.forEach(function (c) { conceitos[String(c.codigo)] = c; });
    ONT.codigos.forEach(function (x) { etapaPorCodigo[x.codigo] = x; });
    var sel = document.getElementById("dp-origem"), tribs = Object.keys(DP.movimentos).sort();
    tribs.forEach(function (t) { sel.appendChild(el("option", { value: t, texto: t })); });
    sel.value = tribs.indexOf("TJSP") >= 0 ? "TJSP" : tribs[0];
    var busca = document.getElementById("dp-busca");
    busca.addEventListener("input", sugere);
    sel.addEventListener("change", function () { sugere(); document.getElementById("dp-resultado").textContent = ""; });
  }

  function sem(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }

  function sugere() {
    var origem = document.getElementById("dp-origem").value, q = sem(document.getElementById("dp-busca").value.trim());
    var ul = document.getElementById("dp-sugestoes");
    ul.textContent = "";
    if (q.length < 2) return;
    var itens = Object.keys(movPorTrib[origem] || {}).map(function (c) { return movPorTrib[origem][c]; })
      .filter(function (it) { return String(it.codigo).indexOf(q) === 0 || sem(it.nome).indexOf(q) >= 0 || sem(it.nomeOficial).indexOf(q) >= 0; })
      .sort(function (a, b) { return (b.count || 0) - (a.count || 0); }).slice(0, 12);
    if (!itens.length) { ul.appendChild(el("li", { texto: "Nenhum movimento com esse nome ou código em " + origem + "." })); return; }
    itens.forEach(function (it) {
      var li = el("li", { tabindex: "0", role: "option" }, [it.nome + " ", el("small", { texto: "· código " + it.codigo })]);
      var escolhe = function () { ul.textContent = ""; document.getElementById("dp-busca").value = it.nome; resultado(origem, String(it.codigo)); };
      li.addEventListener("click", escolhe);
      li.addEventListener("keydown", function (ev) { if (ev.key === "Enter") escolhe(); });
      ul.appendChild(li);
    });
  }

  function resultado(origem, cod) {
    var alvo = document.getElementById("dp-resultado"), mov = movPorTrib[origem][cod], pos = etapaPorCodigo[cod];
    alvo.textContent = "";
    var etapaTxt = pos ? (NOME_ETAPA[pos.etapa] || pos.etapa) : "sem posição pelo código";
    alvo.appendChild(el("div", { classe: "resumo" }, [
      el("b", { texto: mov.nome }), el("span", { texto: origem + " · código TPU " + cod }),
      el("span", null, ["Etapa: ", el("span", { classe: "selo etapa-selo", texto: etapaTxt })])
    ]));
    var oficial = conceitos[cod] ? conceitos[cod].nome : null;  // igual a traduz(): só o nome oficial dos conceitos compartilhados
    var destinos = Object.keys(movPorTrib).sort(function (a, b) { return a.localeCompare(b, "pt-BR", { numeric: true }); }).filter(function (t) { return t !== origem; });
    var com = destinos.filter(function (t) { return !!movPorTrib[t][cod]; });

    // destaque: em quais tribunais existe a correlação (o mesmo código TPU)
    var bloco = el("div", { classe: "correlacao" }, [
      el("h3", { texto: "Correlação em " + com.length + " de " + destinos.length + " tribunais" }),
      el("p", { texto: com.length
        ? "Em laranja, os tribunais que usam o mesmo código TPU: ali o movimento tem equivalência de confiança alta. Os apagados não usam esse código."
        : "Nenhum outro tribunal usa esse código TPU: não há equivalência de confiança alta." })
    ]);
    RAMOS.forEach(function (r) {
      var ts = destinos.filter(r.teste);
      if (!ts.length) return;
      var n = ts.filter(function (t) { return !!movPorTrib[t][cod]; }).length;
      var chips = el("div", { classe: "chips-trib" });
      ts.forEach(function (t) {
        var tem = !!movPorTrib[t][cod];
        chips.appendChild(el("span", { classe: "trib" + (tem ? " tem" : ""), texto: t, title: tem ? t + ": " + movPorTrib[t][cod].nome : t + ": não usa este código" }));
      });
      bloco.appendChild(el("div", { classe: "ramo" }, [el("div", { classe: "ramo-nome" }, [r.nome + " ", el("small", { texto: n + " de " + ts.length })]), chips]));
    });
    alvo.appendChild(bloco);

    // tabela: primeiro os tribunais com correlação
    var tb = el("tbody");
    com.concat(destinos.filter(function (t) { return com.indexOf(t) < 0; })).forEach(function (t) {
      var m = movPorTrib[t][cod];
      var nome, conf;
      if (m) { nome = m.nome; conf = "alta"; }
      else if (oficial) { nome = oficial + " (nome oficial CNJ)"; conf = "baixa"; }
      else { nome = "—"; conf = null; }
      tb.appendChild(el("tr", m ? { classe: "linha-tem" } : null, [el("td", { texto: t }), el("td", { texto: nome }), el("td", null, [selo(conf)])]));
    });
    alvo.appendChild(el("div", { classe: "tabela-rolagem" }, [el("table", { classe: "tabela" }, [
      el("thead", null, [el("tr", null, ["Tribunal de destino", "Como ele chama", "Confiança"].map(function (h) { return el("th", { texto: h }); }))]), tb
    ])]));
  }

  var RAMOS = [
    { nome: "Tribunais superiores", teste: function (t) { return /^(STF|STJ|STM|TST|TSE)$/.test(t); } },
    { nome: "Justiça estadual", teste: function (t) { return /^TJ/.test(t) && !/^TJM(MG|RS|SP)$/.test(t); } },
    { nome: "Justiça militar estadual", teste: function (t) { return /^TJM(MG|RS|SP)$/.test(t); } },
    { nome: "Justiça federal", teste: function (t) { return /^TRF/.test(t); } },
    { nome: "Justiça do trabalho", teste: function (t) { return /^TRT/.test(t); } },
    { nome: "Justiça eleitoral", teste: function (t) { return /^TRE/.test(t); } }
  ];

  /* carga */
  function falha(msg) {
    document.querySelectorAll(".aba").forEach(function (s) { s.appendChild(el("p", { classe: "nota", texto: msg })); });
  }
  fetch(comVersao("data/ontologia.json")).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      ONT = j; visaoGeral(); linhaDoTempo(); classes();
      return fetch(comVersao("depara_consulta.json")).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    })
    .then(function (j) { DP = j; preparaDepara(); })
    .catch(function (e) { falha("Não foi possível carregar os dados (" + e.message + "). Abra a página por um servidor, não direto do arquivo."); });
})();
