import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";

type Pagina =
  | "dashboard"
  | "operacoes"
  | "ligadores"
  | "tripeiros"
  | "receber"
  | "gastos"
  | "historico";

type Ligador = {
  id: number;
  nome: string;
  porcentagem: number;
  criado_em?: string;
};

type Tripeiro = {
  id: number;
  nome: string;
  porcentagem: number;
  criado_em?: string;
};

type Operacao = {
  id: number;
  data?: string;
  valor_enviado: number;
  valor_tripeiro: number;
  base_ligador?: number;
  valor_ligador: number;
  valor_escritorio: number;
  ligador_id: number;
  tripeiro_id: number;
  criado_em?: string;
};

type PagamentoLigador = {
  id: number;
  ligador_id: number;
  valor_pago: number;
  data?: string;
  observacao?: string | null;
  criado_em?: string;
};

type Gasto = {
  id: number;
  descricao: string;
  valor: number;
  data?: string;
  criado_em?: string;
};

type ResumoLigador = {
  ligadorId: number;
  nome: string;
  porcentagem: number;
  totalMandado: number;
  totalReceber: number;
  totalPago: number;
  saldoPendente: number;
  operacoes: number;
};

function formatMoney(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function parseCurrencyInput(value: string) {
  const cleaned = value.replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "");
  const n = Number(cleaned);
  return Number.isNaN(n) ? 0 : n;
}

function maskCurrencyInput(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  const n = Number(digits) / 100;
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function calcularOperacao(valorEnviado: number, pctTripeiro: number, pctLigador: number) {
  const valorTripeiro = valorEnviado * (pctTripeiro / 100);
  const baseLigador = valorEnviado - valorTripeiro;
  const valorLigador = baseLigador * (pctLigador / 100);
  const valorEscritorio = valorEnviado - valorTripeiro - valorLigador;

  return {
    valorTripeiro,
    baseLigador,
    valorLigador,
    valorEscritorio,
  };
}

export default function App() {
  const [pagina, setPagina] = useState<Pagina>("dashboard");

  const [ligadores, setLigadores] = useState<Ligador[]>([]);
  const [tripeiros, setTripeiros] = useState<Tripeiro[]>([]);
  const [operacoes, setOperacoes] = useState<Operacao[]>([]);
  const [pagamentosLigadores, setPagamentosLigadores] = useState<PagamentoLigador[]>([]);
  const [gastos, setGastos] = useState<Gasto[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [novoLigadorNome, setNovoLigadorNome] = useState("");
  const [novoLigadorPct, setNovoLigadorPct] = useState("");
  const [editandoLigadorId, setEditandoLigadorId] = useState<number | null>(null);
  const [editLigadorNome, setEditLigadorNome] = useState("");
  const [editLigadorPct, setEditLigadorPct] = useState("");

  const [novoTripeiroNome, setNovoTripeiroNome] = useState("");
  const [novoTripeiroPct, setNovoTripeiroPct] = useState("");
  const [editandoTripeiroId, setEditandoTripeiroId] = useState<number | null>(null);
  const [editTripeiroNome, setEditTripeiroNome] = useState("");
  const [editTripeiroPct, setEditTripeiroPct] = useState("");

  const [valorOperacao, setValorOperacao] = useState("");
  const [ligadorSelecionado, setLigadorSelecionado] = useState<number | "">("");
  const [tripeiroSelecionado, setTripeiroSelecionado] = useState<number | "">("");
  const [editandoOperacaoId, setEditandoOperacaoId] = useState<number | null>(null);

  const [resultadoPreview, setResultadoPreview] = useState<{
    valorTripeiro: number;
    baseLigador: number;
    valorLigador: number;
    valorEscritorio: number;
  } | null>(null);

  const [pagamentoLigadorId, setPagamentoLigadorId] = useState<number | "">("");
  const [valorPagamento, setValorPagamento] = useState("");
  const [observacaoPagamento, setObservacaoPagamento] = useState("");
  const [editandoPagamentoId, setEditandoPagamentoId] = useState<number | null>(null);

  const [descricaoGasto, setDescricaoGasto] = useState("");
  const [valorGasto, setValorGasto] = useState("");
  const [editandoGastoId, setEditandoGastoId] = useState<number | null>(null);

  async function buscarTudo() {
    setCarregando(true);
    setErro("");

    const [ligadoresRes, tripeirosRes, operacoesRes, pagamentosRes, gastosRes] = await Promise.all([
      supabase.from("ligadores").select("*").order("id", { ascending: true }),
      supabase.from("tripeiros").select("*").order("id", { ascending: true }),
      supabase.from("operacoes").select("*").order("id", { ascending: false }),
      supabase.from("pagamentos_ligadores").select("*").order("id", { ascending: false }),
      supabase.from("gastos").select("*").order("id", { ascending: false }),
    ]);

    if (
      ligadoresRes.error ||
      tripeirosRes.error ||
      operacoesRes.error ||
      pagamentosRes.error ||
      gastosRes.error
    ) {
      setErro(
        ligadoresRes.error?.message ||
          tripeirosRes.error?.message ||
          operacoesRes.error?.message ||
          pagamentosRes.error?.message ||
          gastosRes.error?.message ||
          "Erro ao carregar dados."
      );
      setCarregando(false);
      return;
    }

    setLigadores((ligadoresRes.data as Ligador[]) || []);
    setTripeiros((tripeirosRes.data as Tripeiro[]) || []);
    setOperacoes((operacoesRes.data as Operacao[]) || []);
    setPagamentosLigadores((pagamentosRes.data as PagamentoLigador[]) || []);
    setGastos((gastosRes.data as Gasto[]) || []);
    setCarregando(false);
  }

  useEffect(() => {
    buscarTudo();
  }, []);

  useEffect(() => {
    if (ligadorSelecionado === "" || tripeiroSelecionado === "" || !valorOperacao) {
      setResultadoPreview(null);
      return;
    }

    const ligador = ligadores.find((l) => l.id === ligadorSelecionado);
    const tripeiro = tripeiros.find((t) => t.id === tripeiroSelecionado);
    const valor = parseCurrencyInput(valorOperacao);

    if (!ligador || !tripeiro || valor <= 0) {
      setResultadoPreview(null);
      return;
    }

    setResultadoPreview(calcularOperacao(valor, tripeiro.porcentagem, ligador.porcentagem));
  }, [valorOperacao, ligadorSelecionado, tripeiroSelecionado, ligadores, tripeiros]);

  async function cadastrarLigador() {
    if (!novoLigadorNome.trim() || !novoLigadorPct.trim()) {
      alert("Preencha nome e porcentagem do ligador.");
      return;
    }

    const porcentagem = Number(novoLigadorPct.replace(",", "."));
    if (Number.isNaN(porcentagem)) {
      alert("Porcentagem do ligador inválida.");
      return;
    }

    const { error } = await supabase.from("ligadores").insert({
      nome: novoLigadorNome.trim(),
      porcentagem,
    });

    if (error) {
      alert(error.message);
      return;
    }

    setNovoLigadorNome("");
    setNovoLigadorPct("");
    buscarTudo();
  }

  function iniciarEdicaoLigador(item: Ligador) {
    setEditandoLigadorId(item.id);
    setEditLigadorNome(item.nome);
    setEditLigadorPct(String(item.porcentagem));
  }

  function cancelarEdicaoLigador() {
    setEditandoLigadorId(null);
    setEditLigadorNome("");
    setEditLigadorPct("");
  }

  async function salvarEdicaoLigador() {
    if (!editandoLigadorId || !editLigadorNome.trim() || !editLigadorPct.trim()) {
      alert("Preencha nome e porcentagem.");
      return;
    }

    const porcentagem = Number(editLigadorPct.replace(",", "."));
    if (Number.isNaN(porcentagem)) {
      alert("Porcentagem inválida.");
      return;
    }

    const { error } = await supabase
      .from("ligadores")
      .update({
        nome: editLigadorNome.trim(),
        porcentagem,
      })
      .eq("id", editandoLigadorId);

    if (error) {
      alert(error.message);
      return;
    }

    cancelarEdicaoLigador();
    buscarTudo();
  }

  async function removerLigador(id: number) {
    const temOperacao = operacoes.some((op) => op.ligador_id === id);
    const temPagamento = pagamentosLigadores.some((pg) => pg.ligador_id === id);

    if (temOperacao || temPagamento) {
      alert("Não dá para remover esse ligador porque ele já possui operações ou pagamentos vinculados.");
      return;
    }

    const ok = window.confirm("Tem certeza que deseja remover este ligador?");
    if (!ok) return;

    const { error } = await supabase.from("ligadores").delete().eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    if (editandoLigadorId === id) cancelarEdicaoLigador();
    buscarTudo();
  }

  async function cadastrarTripeiro() {
    if (!novoTripeiroNome.trim() || !novoTripeiroPct.trim()) {
      alert("Preencha nome e porcentagem do tripeiro.");
      return;
    }

    const porcentagem = Number(novoTripeiroPct.replace(",", "."));
    if (Number.isNaN(porcentagem)) {
      alert("Porcentagem do tripeiro inválida.");
      return;
    }

    const { error } = await supabase.from("tripeiros").insert({
      nome: novoTripeiroNome.trim(),
      porcentagem,
    });

    if (error) {
      alert(error.message);
      return;
    }

    setNovoTripeiroNome("");
    setNovoTripeiroPct("");
    buscarTudo();
  }

  function iniciarEdicaoTripeiro(item: Tripeiro) {
    setEditandoTripeiroId(item.id);
    setEditTripeiroNome(item.nome);
    setEditTripeiroPct(String(item.porcentagem));
  }

  function cancelarEdicaoTripeiro() {
    setEditandoTripeiroId(null);
    setEditTripeiroNome("");
    setEditTripeiroPct("");
  }

  async function salvarEdicaoTripeiro() {
    if (!editandoTripeiroId || !editTripeiroNome.trim() || !editTripeiroPct.trim()) {
      alert("Preencha nome e porcentagem.");
      return;
    }

    const porcentagem = Number(editTripeiroPct.replace(",", "."));
    if (Number.isNaN(porcentagem)) {
      alert("Porcentagem inválida.");
      return;
    }

    const { error } = await supabase
      .from("tripeiros")
      .update({
        nome: editTripeiroNome.trim(),
        porcentagem,
      })
      .eq("id", editandoTripeiroId);

    if (error) {
      alert(error.message);
      return;
    }

    cancelarEdicaoTripeiro();
    buscarTudo();
  }

  async function removerTripeiro(id: number) {
    const temOperacao = operacoes.some((op) => op.tripeiro_id === id);

    if (temOperacao) {
      alert("Não dá para remover esse tripeiro porque ele já possui operações vinculadas.");
      return;
    }

    const ok = window.confirm("Tem certeza que deseja remover este tripeiro?");
    if (!ok) return;

    const { error } = await supabase.from("tripeiros").delete().eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    if (editandoTripeiroId === id) cancelarEdicaoTripeiro();
    buscarTudo();
  }

  async function salvarOperacao() {
    if (ligadorSelecionado === "" || tripeiroSelecionado === "" || !valorOperacao) {
      alert("Preencha valor, ligador e tripeiro.");
      return;
    }

    const ligador = ligadores.find((l) => l.id === ligadorSelecionado);
    const tripeiro = tripeiros.find((t) => t.id === tripeiroSelecionado);
    const valor = parseCurrencyInput(valorOperacao);

    if (!ligador || !tripeiro || valor <= 0) {
      alert("Dados da operação inválidos.");
      return;
    }

    const calc = calcularOperacao(valor, tripeiro.porcentagem, ligador.porcentagem);

    if (editandoOperacaoId) {
      const { error } = await supabase
        .from("operacoes")
        .update({
          valor_enviado: valor,
          valor_tripeiro: calc.valorTripeiro,
          base_ligador: calc.baseLigador,
          valor_ligador: calc.valorLigador,
          valor_escritorio: calc.valorEscritorio,
          ligador_id: ligador.id,
          tripeiro_id: tripeiro.id,
        })
        .eq("id", editandoOperacaoId);

      if (error) {
        alert(error.message);
        return;
      }
    } else {
      const { error } = await supabase.from("operacoes").insert({
        valor_enviado: valor,
        valor_tripeiro: calc.valorTripeiro,
        base_ligador: calc.baseLigador,
        valor_ligador: calc.valorLigador,
        valor_escritorio: calc.valorEscritorio,
        ligador_id: ligador.id,
        tripeiro_id: tripeiro.id,
      });

      if (error) {
        alert(error.message);
        return;
      }
    }

    limparFormularioOperacao();
    await buscarTudo();
    setPagina("historico");
  }

  function editarOperacao(op: Operacao) {
    setEditandoOperacaoId(op.id);
    setValorOperacao(maskCurrencyInput(String(Math.round(Number(op.valor_enviado) * 100))));
    setLigadorSelecionado(op.ligador_id);
    setTripeiroSelecionado(op.tripeiro_id);
    setPagina("operacoes");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removerOperacao(id: number) {
    const ok = window.confirm("Tem certeza que deseja remover esta operação?");
    if (!ok) return;

    const { error } = await supabase.from("operacoes").delete().eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    if (editandoOperacaoId === id) limparFormularioOperacao();
    buscarTudo();
  }

  function limparFormularioOperacao() {
    setEditandoOperacaoId(null);
    setValorOperacao("");
    setLigadorSelecionado("");
    setTripeiroSelecionado("");
    setResultadoPreview(null);
  }

  async function registrarPagamentoLigador() {
    if (pagamentoLigadorId === "" || !valorPagamento) {
      alert("Selecione o ligador e informe o valor do pagamento.");
      return;
    }

    const valor = parseCurrencyInput(valorPagamento);
    if (valor <= 0) {
      alert("Valor do pagamento inválido.");
      return;
    }

    if (editandoPagamentoId) {
      const { error } = await supabase
        .from("pagamentos_ligadores")
        .update({
          ligador_id: pagamentoLigadorId,
          valor_pago: valor,
          observacao: observacaoPagamento.trim() || null,
        })
        .eq("id", editandoPagamentoId);

      if (error) {
        alert(error.message);
        return;
      }
    } else {
      const { error } = await supabase.from("pagamentos_ligadores").insert({
        ligador_id: pagamentoLigadorId,
        valor_pago: valor,
        observacao: observacaoPagamento.trim() || null,
      });

      if (error) {
        alert(error.message);
        return;
      }
    }

    limparFormularioPagamento();
    await buscarTudo();
  }

  function editarPagamento(pg: PagamentoLigador) {
    setEditandoPagamentoId(pg.id);
    setPagamentoLigadorId(pg.ligador_id);
    setValorPagamento(maskCurrencyInput(String(Math.round(Number(pg.valor_pago) * 100))));
    setObservacaoPagamento(pg.observacao || "");
    setPagina("receber");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removerPagamento(id: number) {
    const ok = window.confirm("Tem certeza que deseja remover este pagamento?");
    if (!ok) return;

    const { error } = await supabase.from("pagamentos_ligadores").delete().eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    if (editandoPagamentoId === id) limparFormularioPagamento();
    buscarTudo();
  }

  function limparFormularioPagamento() {
    setEditandoPagamentoId(null);
    setPagamentoLigadorId("");
    setValorPagamento("");
    setObservacaoPagamento("");
  }

  async function salvarGasto() {
    if (!descricaoGasto.trim() || !valorGasto) {
      alert("Preencha descrição e valor do gasto.");
      return;
    }

    const valor = parseCurrencyInput(valorGasto);
    if (valor <= 0) {
      alert("Valor do gasto inválido.");
      return;
    }

    if (editandoGastoId) {
      const { error } = await supabase
        .from("gastos")
        .update({
          descricao: descricaoGasto.trim(),
          valor,
        })
        .eq("id", editandoGastoId);

      if (error) {
        alert(error.message);
        return;
      }
    } else {
      const { error } = await supabase.from("gastos").insert({
        descricao: descricaoGasto.trim(),
        valor,
      });

      if (error) {
        alert(error.message);
        return;
      }
    }

    limparFormularioGasto();
    await buscarTudo();
  }

  function editarGasto(gasto: Gasto) {
    setEditandoGastoId(gasto.id);
    setDescricaoGasto(gasto.descricao);
    setValorGasto(maskCurrencyInput(String(Math.round(Number(gasto.valor) * 100))));
    setPagina("gastos");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removerGasto(id: number) {
    const ok = window.confirm("Tem certeza que deseja remover este gasto?");
    if (!ok) return;

    const { error } = await supabase.from("gastos").delete().eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    if (editandoGastoId === id) limparFormularioGasto();
    buscarTudo();
  }

  function limparFormularioGasto() {
    setEditandoGastoId(null);
    setDescricaoGasto("");
    setValorGasto("");
  }

  const resumoLigadores: ResumoLigador[] = useMemo(() => {
    return ligadores.map((ligador) => {
      const ops = operacoes.filter((op) => op.ligador_id === ligador.id);
      const pgs = pagamentosLigadores.filter((pg) => pg.ligador_id === ligador.id);

      const totalMandado = ops.reduce((acc, item) => acc + Number(item.valor_enviado), 0);
      const totalReceber = ops.reduce((acc, item) => acc + Number(item.valor_ligador), 0);
      const totalPago = pgs.reduce((acc, item) => acc + Number(item.valor_pago), 0);
      const saldoPendente = totalReceber - totalPago;

      return {
        ligadorId: ligador.id,
        nome: ligador.nome,
        porcentagem: Number(ligador.porcentagem),
        totalMandado,
        totalReceber,
        totalPago,
        saldoPendente,
        operacoes: ops.length,
      };
    });
  }, [ligadores, operacoes, pagamentosLigadores]);

  const totalEnviado = operacoes.reduce((acc, item) => acc + Number(item.valor_enviado), 0);
  const totalTripeiros = operacoes.reduce((acc, item) => acc + Number(item.valor_tripeiro), 0);
  const totalLigadores = operacoes.reduce((acc, item) => acc + Number(item.valor_ligador), 0);
  const totalEscritorioBruto = operacoes.reduce(
    (acc, item) => acc + Number(item.valor_escritorio),
    0
  );
  const totalGastos = gastos.reduce((acc, item) => acc + Number(item.valor), 0);
  const totalEscritorioLiquido = totalEscritorioBruto - totalGastos;

  const menu = [
    { id: "dashboard", label: "Painel" },
    { id: "operacoes", label: "Operações" },
    { id: "ligadores", label: "Ligadores" },
    { id: "tripeiros", label: "Tripeiros" },
    { id: "receber", label: "A receber" },
    { id: "gastos", label: "Gastos" },
    { id: "historico", label: "Histórico" },
  ] as const;

  return (
    <div style={styles.app}>
      <aside style={styles.sidebar}>
        <div>
          <div style={styles.logoWrap}>
            <div style={styles.logoBadge}>016</div>
            <div>
              <div style={styles.logoTitle}>TROPA DO NOBRUXO</div>
              <div style={styles.logoSub}>painel premium</div>
            </div>
          </div>

          <div style={styles.menuWrap}>
            {menu.map((item) => (
              <button
                key={item.id}
                onClick={() => setPagina(item.id)}
                style={{
                  ...styles.menuButton,
                  ...(pagina === item.id ? styles.menuButtonActive : {}),
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div style={styles.sidebarFooter}>
          <div style={styles.footerCard}>
            <div style={styles.footerLabel}>Escritório líquido</div>
            <div style={styles.footerValue}>{formatMoney(totalEscritorioLiquido)}</div>
          </div>
        </div>
      </aside>

      <main style={styles.main}>
        <header style={styles.topbar}>
          <div>
            <div style={styles.topbarEyebrow}>controle financeiro</div>
            <h1 style={styles.topbarTitle}>PAINEL TROPA DO NOBRUXO</h1>
          </div>
          <div style={styles.topbarChip}>Edição Ouro Escuro</div>
        </header>

        {erro ? <div style={styles.errorBox}>{erro}</div> : null}

        {carregando ? (
          <div style={styles.loadingBox}>Carregando painel...</div>
        ) : (
          <>
            {pagina === "dashboard" && (
              <>
                <section style={styles.cardsGrid}>
                  <StatCard label="Total enviado" value={formatMoney(totalEnviado)} />
                  <StatCard label="Total de tripeiros" value={formatMoney(totalTripeiros)} />
                  <StatCard label="Ligadores totais" value={formatMoney(totalLigadores)} />
                  <StatCard label="Escritório bruto" value={formatMoney(totalEscritorioBruto)} />
                  <StatCard label="Total gastos" value={formatMoney(totalGastos)} />
                  <StatCard
                    label="Escritório líquido"
                    value={formatMoney(totalEscritorioLiquido)}
                    highlight
                  />
                </section>

                <section style={styles.sectionGrid}>
                  <div style={styles.panel}>
                    <div style={styles.panelHeader}>
                      <h2 style={styles.panelTitle}>Resumo dos ligadores</h2>
                      <span style={styles.tagGold}>aquisições</span>
                    </div>

                    <div style={styles.tableWrap}>
                      {resumoLigadores.map((item) => (
                        <div key={item.ligadorId} style={styles.rowCard}>
                          <div>
                            <div style={styles.rowTitle}>{item.nome}</div>
                            <div style={styles.rowSub}>{item.porcentagem}%</div>
                          </div>
                          <div style={styles.rowRight}>
                            <div style={styles.rowMoney}>{formatMoney(item.totalReceber)}</div>
                            <div style={styles.rowSub}>saldo bruto</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={styles.panel}>
                    <div style={styles.panelHeader}>
                      <h2 style={styles.panelTitle}>Radar do escritório</h2>
                      <span style={styles.tagSilver}>premium</span>
                    </div>

                    <div style={styles.radarGrid}>
                      <MiniInfo label="Ligadores cadastrados" value={String(ligadores.length)} />
                      <MiniInfo label="Tripeiros cadastrados" value={String(tripeiros.length)} />
                      <MiniInfo label="Operações" value={String(operacoes.length)} />
                      <MiniInfo label="Pagamentos" value={String(pagamentosLigadores.length)} />
                      <MiniInfo label="Gastos" value={String(gastos.length)} />
                      <MiniInfo label="Lucro líquido" value={formatMoney(totalEscritorioLiquido)} />
                    </div>
                  </div>
                </section>
              </>
            )}

            {pagina === "operacoes" && (
              <section style={styles.pageGrid}>
                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>
                      {editandoOperacaoId ? "Editar operação" : "Nova operação"}
                    </h2>
                    <span style={styles.tagGold}>tripeiro → ligador → escritório</span>
                  </div>

                  <div style={styles.formGrid}>
                    <Field label="Valor enviado">
                      <input
                        value={valorOperacao}
                        onChange={(e) => setValorOperacao(maskCurrencyInput(e.target.value))}
                        placeholder="0,00"
                        style={styles.input}
                      />
                    </Field>

                    <Field label="Ligador">
                      <select
                        value={ligadorSelecionado}
                        onChange={(e) =>
                          setLigadorSelecionado(e.target.value ? Number(e.target.value) : "")
                        }
                        style={styles.input}
                      >
                        <option value="">Selecionar ligador</option>
                        {ligadores.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.nome} - {item.porcentagem}%
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Tripeiro">
                      <select
                        value={tripeiroSelecionado}
                        onChange={(e) =>
                          setTripeiroSelecionado(e.target.value ? Number(e.target.value) : "")
                        }
                        style={styles.input}
                      >
                        <option value="">Selecionar tripeiro</option>
                        {tripeiros.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.nome} - {item.porcentagem}%
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <div style={styles.actionRow}>
                    <button onClick={salvarOperacao} style={styles.primaryButtonHalf}>
                      {editandoOperacaoId ? "Salvar alteração" : "Salvar operação"}
                    </button>

                    {editandoOperacaoId ? (
                      <button onClick={limparFormularioOperacao} style={styles.secondaryButtonHalf}>
                        Cancelar edição
                      </button>
                    ) : null}
                  </div>
                </div>

                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>Prévia do cálculo</h2>
                    <span style={styles.tagSilver}>automático</span>
                  </div>

                  {resultadoPreview ? (
                    <div style={styles.previewGrid}>
                      <PreviewCard label="Tripeiro" value={formatMoney(resultadoPreview.valorTripeiro)} />
                      <PreviewCard label="Base do ligador" value={formatMoney(resultadoPreview.baseLigador)} />
                      <PreviewCard label="Ligador" value={formatMoney(resultadoPreview.valorLigador)} />
                      <PreviewCard label="Escritório" value={formatMoney(resultadoPreview.valorEscritorio)} />
                    </div>
                  ) : (
                    <div style={styles.emptyState}>Preencha os dados para ver o cálculo.</div>
                  )}
                </div>
              </section>
            )}

            {pagina === "ligadores" && (
              <section style={styles.pageGrid}>
                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>Cadastrar ligador</h2>
                    <span style={styles.tagGold}>equipe</span>
                  </div>

                  <div style={styles.formGrid2}>
                    <Field label="Nome">
                      <input
                        value={novoLigadorNome}
                        onChange={(e) => setNovoLigadorNome(e.target.value)}
                        placeholder="Nome do ligador"
                        style={styles.input}
                      />
                    </Field>
                    <Field label="Porcentagem">
                      <input
                        value={novoLigadorPct}
                        onChange={(e) => setNovoLigadorPct(e.target.value)}
                        placeholder="Ex: 50"
                        style={styles.input}
                      />
                    </Field>
                  </div>

                  <button onClick={cadastrarLigador} style={styles.primaryButton}>
                    Cadastrar ligador
                  </button>
                </div>

                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>Ligadores cadastrados</h2>
                    <span style={styles.tagSilver}>{ligadores.length} registros</span>
                  </div>

                  <div style={styles.tableWrap}>
                    {ligadores.map((item) => (
                      <div key={item.id} style={styles.rowCard}>
                        {editandoLigadorId === item.id ? (
                          <div style={styles.editCardGrid}>
                            <input
                              value={editLigadorNome}
                              onChange={(e) => setEditLigadorNome(e.target.value)}
                              style={styles.input}
                              placeholder="Nome"
                            />
                            <input
                              value={editLigadorPct}
                              onChange={(e) => setEditLigadorPct(e.target.value)}
                              style={styles.input}
                              placeholder="Porcentagem"
                            />
                            <div style={styles.smallActionRow}>
                              <button onClick={salvarEdicaoLigador} style={styles.smallPrimaryButton}>
                                Salvar
                              </button>
                              <button onClick={cancelarEdicaoLigador} style={styles.smallSecondaryButton}>
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div>
                              <div style={styles.rowTitle}>{item.nome}</div>
                              <div style={styles.rowSub}>Ligador principal</div>
                            </div>
                            <div style={styles.rowRight}>
                              <div style={styles.rowMoney}>{item.porcentagem}%</div>
                              <div style={styles.rowSub}>participação</div>
                            </div>
                            <div style={styles.itemButtons}>
                              <button onClick={() => iniciarEdicaoLigador(item)} style={styles.editButton}>
                                Editar
                              </button>
                              <button onClick={() => removerLigador(item.id)} style={styles.deleteButton}>
                                Remover
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {pagina === "tripeiros" && (
              <section style={styles.pageGrid}>
                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>Cadastrar tripeiro</h2>
                    <span style={styles.tagGold}>apoio</span>
                  </div>

                  <div style={styles.formGrid2}>
                    <Field label="Nome">
                      <input
                        value={novoTripeiroNome}
                        onChange={(e) => setNovoTripeiroNome(e.target.value)}
                        placeholder="Nome do tripeiro"
                        style={styles.input}
                      />
                    </Field>
                    <Field label="Porcentagem">
                      <input
                        value={novoTripeiroPct}
                        onChange={(e) => setNovoTripeiroPct(e.target.value)}
                        placeholder="Ex: 30"
                        style={styles.input}
                      />
                    </Field>
                  </div>

                  <button onClick={cadastrarTripeiro} style={styles.primaryButton}>
                    Cadastrar tripeiro
                  </button>
                </div>

                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>Tripeiros cadastrados</h2>
                    <span style={styles.tagSilver}>{tripeiros.length} registros</span>
                  </div>

                  <div style={styles.tableWrap}>
                    {tripeiros.map((item) => (
                      <div key={item.id} style={styles.rowCard}>
                        {editandoTripeiroId === item.id ? (
                          <div style={styles.editCardGrid}>
                            <input
                              value={editTripeiroNome}
                              onChange={(e) => setEditTripeiroNome(e.target.value)}
                              style={styles.input}
                              placeholder="Nome"
                            />
                            <input
                              value={editTripeiroPct}
                              onChange={(e) => setEditTripeiroPct(e.target.value)}
                              style={styles.input}
                              placeholder="Porcentagem"
                            />
                            <div style={styles.smallActionRow}>
                              <button onClick={salvarEdicaoTripeiro} style={styles.smallPrimaryButton}>
                                Salvar
                              </button>
                              <button onClick={cancelarEdicaoTripeiro} style={styles.smallSecondaryButton}>
                                Cancelar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div>
                              <div style={styles.rowTitle}>{item.nome}</div>
                              <div style={styles.rowSub}>Tripeiro</div>
                            </div>
                            <div style={styles.rowRight}>
                              <div style={styles.rowMoney}>{item.porcentagem}%</div>
                              <div style={styles.rowSub}>participação</div>
                            </div>
                            <div style={styles.itemButtons}>
                              <button onClick={() => iniciarEdicaoTripeiro(item)} style={styles.editButton}>
                                Editar
                              </button>
                              <button onClick={() => removerTripeiro(item.id)} style={styles.deleteButton}>
                                Remover
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {pagina === "receber" && (
              <section style={styles.pageGrid}>
                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>
                      {editandoPagamentoId ? "Editar pagamento do ligador" : "Baixar pagamento do ligador"}
                    </h2>
                    <span style={styles.tagGold}>financeiro</span>
                  </div>

                  <div style={styles.formGrid}>
                    <Field label="Ligador">
                      <select
                        value={pagamentoLigadorId}
                        onChange={(e) =>
                          setPagamentoLigadorId(e.target.value ? Number(e.target.value) : "")
                        }
                        style={styles.input}
                      >
                        <option value="">Selecionar ligador</option>
                        {ligadores.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.nome}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Valor pago">
                      <input
                        value={valorPagamento}
                        onChange={(e) => setValorPagamento(maskCurrencyInput(e.target.value))}
                        placeholder="0,00"
                        style={styles.input}
                      />
                    </Field>

                    <Field label="Observação">
                      <input
                        value={observacaoPagamento}
                        onChange={(e) => setObservacaoPagamento(e.target.value)}
                        placeholder="Obs do pagamento"
                        style={styles.input}
                      />
                    </Field>
                  </div>

                  <div style={styles.actionRow}>
                    <button onClick={registrarPagamentoLigador} style={styles.primaryButtonHalf}>
                      {editandoPagamentoId ? "Salvar alteração" : "Registrar pagamento"}
                    </button>

                    {editandoPagamentoId ? (
                      <button onClick={limparFormularioPagamento} style={styles.secondaryButtonHalf}>
                        Cancelar edição
                      </button>
                    ) : null}
                  </div>
                </div>

                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>Contas a receber</h2>
                    <span style={styles.tagSilver}>saldo pendente</span>
                  </div>

                  <div style={styles.receberGrid}>
                    {resumoLigadores.map((item) => (
                      <div key={item.ligadorId} style={styles.receberCard}>
                        <div style={styles.receberTop}>
                          <div>
                            <div style={styles.rowTitle}>{item.nome}</div>
                            <div style={styles.rowSub}>{item.operacoes} operações</div>
                          </div>
                          <div style={styles.percentBadge}>{item.porcentagem}%</div>
                        </div>

                        <div style={styles.receberBody}>
                          <InfoLine label="Mandou pra rua" value={formatMoney(item.totalMandado)} />
                          <InfoLine label="Tem a receber" value={formatMoney(item.totalReceber)} />
                          <InfoLine label="Já foi pago" value={formatMoney(item.totalPago)} />
                          <InfoLine label="Saldo pendente" value={formatMoney(item.saldoPendente)} highlight />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>Histórico de pagamentos</h2>
                    <span style={styles.tagGold}>{pagamentosLigadores.length} registros</span>
                  </div>

                  <div style={styles.tableWrap}>
                    {pagamentosLigadores.map((pg) => {
                      const ligador = ligadores.find((l) => l.id === pg.ligador_id);
                      return (
                        <div key={pg.id} style={styles.rowCard}>
                          <div>
                            <div style={styles.rowTitle}>{ligador?.nome || "Ligador removido"}</div>
                            <div style={styles.rowSub}>{pg.observacao || "Sem observação"}</div>
                          </div>
                          <div style={styles.rowRight}>
                            <div style={styles.rowMoney}>{formatMoney(Number(pg.valor_pago))}</div>
                            <div style={styles.rowSub}>pagamento</div>
                          </div>
                          <div style={styles.itemButtons}>
                            <button onClick={() => editarPagamento(pg)} style={styles.editButton}>
                              Editar
                            </button>
                            <button onClick={() => removerPagamento(pg.id)} style={styles.deleteButton}>
                              Remover
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {pagina === "gastos" && (
              <section style={styles.pageGrid}>
                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>
                      {editandoGastoId ? "Editar gasto do escritório" : "Lançar gasto do escritório"}
                    </h2>
                    <span style={styles.tagGold}>desconta do escritório</span>
                  </div>

                  <div style={styles.formGrid2}>
                    <Field label="Descrição">
                      <input
                        value={descricaoGasto}
                        onChange={(e) => setDescricaoGasto(e.target.value)}
                        placeholder="Ex: aluguel, comissão, internet..."
                        style={styles.input}
                      />
                    </Field>

                    <Field label="Valor">
                      <input
                        value={valorGasto}
                        onChange={(e) => setValorGasto(maskCurrencyInput(e.target.value))}
                        placeholder="0,00"
                        style={styles.input}
                      />
                    </Field>
                  </div>

                  <div style={styles.actionRow}>
                    <button onClick={salvarGasto} style={styles.primaryButtonHalf}>
                      {editandoGastoId ? "Salvar alteração" : "Registrar gasto"}
                    </button>

                    {editandoGastoId ? (
                      <button onClick={limparFormularioGasto} style={styles.secondaryButtonHalf}>
                        Cancelar edição
                      </button>
                    ) : null}
                  </div>
                </div>

                <div style={styles.cardsGrid}>
                  <StatCard label="Escritório bruto" value={formatMoney(totalEscritorioBruto)} />
                  <StatCard label="Total de gastos" value={formatMoney(totalGastos)} />
                  <StatCard
                    label="Escritório líquido"
                    value={formatMoney(totalEscritorioLiquido)}
                    highlight
                  />
                </div>

                <div style={styles.panelLarge}>
                  <div style={styles.panelHeader}>
                    <h2 style={styles.panelTitle}>Histórico de gastos</h2>
                    <span style={styles.tagSilver}>{gastos.length} registros</span>
                  </div>

                  <div style={styles.tableWrap}>
                    {gastos.map((gasto) => (
                      <div key={gasto.id} style={styles.rowCard}>
                        <div>
                          <div style={styles.rowTitle}>{gasto.descricao}</div>
                          <div style={styles.rowSub}>Gasto do escritório</div>
                        </div>
                        <div style={styles.rowRight}>
                          <div style={styles.rowMoney}>{formatMoney(Number(gasto.valor))}</div>
                          <div style={styles.rowSub}>despesa</div>
                        </div>
                        <div style={styles.itemButtons}>
                          <button onClick={() => editarGasto(gasto)} style={styles.editButton}>
                            Editar
                          </button>
                          <button onClick={() => removerGasto(gasto.id)} style={styles.deleteButton}>
                            Remover
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {pagina === "historico" && (
              <section style={styles.panelLarge}>
                <div style={styles.panelHeader}>
                  <h2 style={styles.panelTitle}>Histórico das operações</h2>
                  <span style={styles.tagGold}>{operacoes.length} lançamentos</span>
                </div>

                <div style={styles.historyGrid}>
                  {operacoes.map((op) => {
                    const ligador = ligadores.find((l) => l.id === op.ligador_id);
                    const tripeiro = tripeiros.find((t) => t.id === op.tripeiro_id);

                    return (
                      <div key={op.id} style={styles.historyCard}>
                        <div style={styles.historyTop}>
                          <div style={styles.historyValue}>{formatMoney(Number(op.valor_enviado))}</div>
                          <div style={styles.historySub}>valor enviado</div>
                        </div>

                        <div style={styles.historyDetails}>
                          <InfoLine label="Ligador" value={ligador?.nome || "—"} />
                          <InfoLine label="Tripeiro" value={tripeiro?.nome || "—"} />
                          <InfoLine label="Tripeiro recebe" value={formatMoney(Number(op.valor_tripeiro))} />
                          <InfoLine label="Ligador recebe" value={formatMoney(Number(op.valor_ligador))} />
                          <InfoLine label="Escritório" value={formatMoney(Number(op.valor_escritorio))} />
                        </div>

                        <div style={styles.cardActionRow}>
                          <button onClick={() => editarOperacao(op)} style={styles.editButton}>
                            Editar
                          </button>
                          <button onClick={() => removerOperacao(op.id)} style={styles.deleteButton}>
                            Remover
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={styles.field}>
      <label style={styles.label}>{label}</label>
      {children}
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div style={{ ...styles.statCard, ...(highlight ? styles.statCardHighlight : {}) }}>
      <div style={styles.statLabel}>{label}</div>
      <div style={styles.statValue}>{value}</div>
    </div>
  );
}

function MiniInfo({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.miniInfo}>
      <div style={styles.miniInfoLabel}>{label}</div>
      <div style={styles.miniInfoValue}>{value}</div>
    </div>
  );
}

function PreviewCard({ label, value }: { label: string; value: string }) {
  return (
    <div style={styles.previewCard}>
      <div style={styles.previewLabel}>{label}</div>
      <div style={styles.previewValue}>{value}</div>
    </div>
  );
}

function InfoLine({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div style={styles.infoLine}>
      <span style={styles.infoLabel}>{label}</span>
      <span style={{ ...styles.infoValue, ...(highlight ? styles.infoValueHighlight : {}) }}>
        {value}
      </span>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  app: {
    minHeight: "100vh",
    width: "100vw",
    background:
      "radial-gradient(circle at top, rgba(255,215,0,0.12) 0%, rgba(8,8,8,1) 26%, rgba(3,3,3,1) 100%)",
    display: "grid",
    gridTemplateColumns: "320px 1fr",
    color: "#fff",
    fontFamily: "Inter, Arial, sans-serif",
  },

  sidebar: {
    minHeight: "100vh",
    borderRight: "1px solid rgba(255,255,255,0.08)",
    background: "linear-gradient(180deg, rgba(14,14,14,0.98), rgba(7,7,7,0.98))",
    padding: 24,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    boxSizing: "border-box",
  },

  logoWrap: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    marginBottom: 30,
  },

  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    background: "linear-gradient(135deg, #ffd700, #8b6b00)",
    color: "#111",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 900,
    fontSize: 22,
    boxShadow: "0 10px 30px rgba(255,215,0,0.18)",
    flexShrink: 0,
  },

  logoTitle: {
    fontSize: 20,
    fontWeight: 900,
    letterSpacing: 1,
  },

  logoSub: {
    color: "#9e9e9e",
    textTransform: "uppercase",
    fontSize: 11,
    letterSpacing: 2,
    marginTop: 4,
  },

  menuWrap: {
    display: "grid",
    gap: 10,
  },

  menuButton: {
    width: "100%",
    padding: "16px 16px",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.02)",
    color: "#c8c8c8",
    textAlign: "left",
    fontSize: 15,
    cursor: "pointer",
    transition: "0.2s",
  },

  menuButtonActive: {
    background: "linear-gradient(90deg, rgba(255,215,0,0.18), rgba(255,255,255,0.02))",
    border: "1px solid rgba(255,215,0,0.35)",
    color: "#ffd700",
    boxShadow: "0 0 20px rgba(255,215,0,0.08)",
  },

  sidebarFooter: {
    marginTop: 30,
  },

  footerCard: {
    padding: 18,
    borderRadius: 16,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)",
  },

  footerLabel: {
    color: "#a3a3a3",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 8,
  },

  footerValue: {
    fontSize: 22,
    fontWeight: 800,
    color: "#ffd700",
    wordBreak: "break-word",
  },

  main: {
    minHeight: "100vh",
    width: "100%",
    padding: 28,
    boxSizing: "border-box",
    overflowX: "hidden",
  },

  topbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 20,
    marginBottom: 24,
    flexWrap: "wrap",
  },

  topbarEyebrow: {
    color: "#8d8d8d",
    textTransform: "uppercase",
    letterSpacing: 2,
    fontSize: 12,
    marginBottom: 8,
  },

  topbarTitle: {
    margin: 0,
    fontSize: 52,
    fontWeight: 900,
    lineHeight: 1.05,
  },

  topbarChip: {
    padding: "14px 18px",
    borderRadius: 999,
    background: "rgba(255,215,0,0.14)",
    color: "#ffd700",
    fontWeight: 700,
    border: "1px solid rgba(255,215,0,0.22)",
    whiteSpace: "nowrap",
  },

  errorBox: {
    marginBottom: 16,
    padding: 16,
    borderRadius: 14,
    background: "rgba(255,70,70,0.10)",
    border: "1px solid rgba(255,70,70,0.30)",
    color: "#ff9494",
  },

  loadingBox: {
    padding: 22,
    borderRadius: 16,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
  },

  cardsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 16,
    marginBottom: 24,
  },

  statCard: {
    padding: 22,
    borderRadius: 22,
    background: "linear-gradient(180deg, rgba(16,16,16,0.98), rgba(8,8,8,0.98))",
    border: "1px solid rgba(255,255,255,0.06)",
    minHeight: 130,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    boxSizing: "border-box",
  },

  statCardHighlight: {
    border: "1px solid rgba(255,215,0,0.25)",
    boxShadow: "0 0 28px rgba(255,215,0,0.08)",
  },

  statLabel: {
    color: "#aaaaaa",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 10,
  },

  statValue: {
    fontSize: 28,
    fontWeight: 900,
    lineHeight: 1.15,
    wordBreak: "break-word",
  },

  sectionGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(420px, 1.2fr) minmax(320px, 0.8fr)",
    gap: 20,
  },

  pageGrid: {
    display: "grid",
    gap: 20,
  },

  panel: {
    padding: 22,
    borderRadius: 24,
    background: "linear-gradient(180deg, rgba(15,15,15,0.98), rgba(6,6,6,0.98))",
    border: "1px solid rgba(255,255,255,0.07)",
    minWidth: 0,
  },

  panelLarge: {
    padding: 26,
    borderRadius: 28,
    background: "linear-gradient(180deg, rgba(15,15,15,0.98), rgba(6,6,6,0.98))",
    border: "1px solid rgba(255,255,255,0.07)",
    boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
    minWidth: 0,
  },

  panelHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
    flexWrap: "wrap",
  },

  panelTitle: {
    margin: 0,
    fontSize: 24,
    fontWeight: 800,
  },

  tagGold: {
    padding: "8px 12px",
    borderRadius: 999,
    background: "rgba(255,215,0,0.12)",
    color: "#ffd700",
    fontSize: 12,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },

  tagSilver: {
    padding: "8px 12px",
    borderRadius: 999,
    background: "rgba(220,220,220,0.08)",
    color: "#d8d8d8",
    fontSize: 12,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },

  field: {
    display: "grid",
    gap: 8,
    minWidth: 0,
  },

  label: {
    fontSize: 13,
    color: "#a7a7a7",
    textTransform: "uppercase",
    letterSpacing: 1.1,
  },

  input: {
    width: "100%",
    padding: "16px 18px",
    borderRadius: 16,
    background: "#0d0d0d",
    border: "1px solid rgba(255,255,255,0.08)",
    color: "#fff",
    fontSize: 16,
    outline: "none",
    boxSizing: "border-box",
  },

  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(220px, 1fr))",
    gap: 16,
    marginBottom: 18,
  },

  formGrid2: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(220px, 1fr))",
    gap: 16,
    marginBottom: 18,
  },

  actionRow: {
    display: "flex",
    gap: 12,
    flexWrap: "wrap",
  },

  primaryButton: {
    width: "100%",
    padding: "18px 20px",
    borderRadius: 16,
    border: "none",
    background: "linear-gradient(90deg, #a67c00, #ffd700, #a67c00)",
    color: "#111",
    fontSize: 18,
    fontWeight: 900,
    cursor: "pointer",
    boxShadow: "0 14px 30px rgba(255,215,0,0.16)",
  },

  primaryButtonHalf: {
    flex: 1,
    minWidth: 220,
    padding: "18px 20px",
    borderRadius: 16,
    border: "none",
    background: "linear-gradient(90deg, #a67c00, #ffd700, #a67c00)",
    color: "#111",
    fontSize: 18,
    fontWeight: 900,
    cursor: "pointer",
    boxShadow: "0 14px 30px rgba(255,215,0,0.16)",
  },

  secondaryButtonHalf: {
    flex: 1,
    minWidth: 220,
    padding: "18px 20px",
    borderRadius: 16,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.03)",
    color: "#fff",
    fontSize: 18,
    fontWeight: 800,
    cursor: "pointer",
  },

  previewGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: 14,
  },

  previewCard: {
    padding: 18,
    borderRadius: 18,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
    minWidth: 0,
  },

  previewLabel: {
    color: "#9f9f9f",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 10,
  },

  previewValue: {
    fontSize: 22,
    fontWeight: 800,
    wordBreak: "break-word",
  },

  emptyState: {
    padding: 24,
    borderRadius: 18,
    textAlign: "center",
    color: "#989898",
    background: "rgba(255,255,255,0.03)",
    border: "1px dashed rgba(255,255,255,0.08)",
  },

  tableWrap: {
    display: "grid",
    gap: 12,
  },

  rowCard: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    padding: 16,
    borderRadius: 18,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
    flexWrap: "wrap",
  },

  rowTitle: {
    fontSize: 18,
    fontWeight: 800,
  },

  rowSub: {
    color: "#a1a1a1",
    fontSize: 13,
    marginTop: 4,
  },

  rowRight: {
    textAlign: "right",
  },

  rowMoney: {
    fontSize: 20,
    fontWeight: 800,
    color: "#ffd700",
    wordBreak: "break-word",
  },

  radarGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(140px, 1fr))",
    gap: 14,
  },

  miniInfo: {
    padding: 18,
    borderRadius: 18,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
    minWidth: 0,
  },

  miniInfoLabel: {
    color: "#9f9f9f",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 10,
  },

  miniInfoValue: {
    fontSize: 26,
    fontWeight: 800,
    wordBreak: "break-word",
  },

  receberGrid: {
    display: "grid",
    gap: 16,
  },

  receberCard: {
    padding: 20,
    borderRadius: 20,
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.06)",
  },

  receberTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
    flexWrap: "wrap",
  },

  percentBadge: {
    padding: "8px 12px",
    borderRadius: 999,
    background: "rgba(255,215,0,0.12)",
    color: "#ffd700",
    fontWeight: 700,
  },

  receberBody: {
    display: "grid",
    gap: 10,
  },

  infoLine: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 20,
    flexWrap: "wrap",
  },

  infoLabel: {
    color: "#b1b1b1",
  },

  infoValue: {
    fontWeight: 700,
    wordBreak: "break-word",
  },

  infoValueHighlight: {
    color: "#ffd700",
  },

  historyGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 16,
  },

  historyCard: {
    padding: 20,
    borderRadius: 20,
    background: "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.015))",
    border: "1px solid rgba(255,255,255,0.06)",
    minWidth: 0,
  },

  historyTop: {
    marginBottom: 14,
  },

  historyValue: {
    fontSize: 28,
    fontWeight: 900,
    color: "#ffd700",
    wordBreak: "break-word",
  },

  historySub: {
    color: "#9b9b9b",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontSize: 12,
    marginTop: 6,
  },

  historyDetails: {
    display: "grid",
    gap: 10,
  },

  cardActionRow: {
    display: "flex",
    gap: 10,
    marginTop: 16,
    flexWrap: "wrap",
  },

  itemButtons: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
  },

  editButton: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid rgba(255,215,0,0.24)",
    background: "rgba(255,215,0,0.10)",
    color: "#ffd700",
    fontWeight: 700,
    cursor: "pointer",
  },

  deleteButton: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid rgba(255,90,90,0.24)",
    background: "rgba(255,90,90,0.10)",
    color: "#ff8d8d",
    fontWeight: 700,
    cursor: "pointer",
  },

  editCardGrid: {
    width: "100%",
    display: "grid",
    gap: 12,
  },

  smallActionRow: {
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
  },

  smallPrimaryButton: {
    padding: "12px 14px",
    borderRadius: 12,
    border: "none",
    background: "linear-gradient(90deg, #a67c00, #ffd700, #a67c00)",
    color: "#111",
    fontWeight: 800,
    cursor: "pointer",
  },

  smallSecondaryButton: {
    padding: "12px 14px",
    borderRadius: 12,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.03)",
    color: "#fff",
    fontWeight: 800,
    cursor: "pointer",
  },
};