import { useEffect, useMemo, useState } from "react";
import { supabase } from "./lib/supabase";
import PainelInterno from "./PainelInterno";

type SessaoUsuario = {
  email: string;
};

export default function App() {
  const [carregando, setCarregando] = useState(true);
  const [logando, setLogando] = useState(false);
  const [usuario, setUsuario] = useState<SessaoUsuario | null>(null);

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarSessao() {
      const { data, error } = await supabase.auth.getSession();

      if (!ativo) return;

      if (error) {
        setErro(error.message);
      }

      const user = data.session?.user;
      setUsuario(user?.email ? { email: user.email } : null);
      setCarregando(false);
    }

    carregarSessao();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setUsuario(user?.email ? { email: user.email } : null);
    });

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    if (!email.trim() || !senha.trim()) {
      setErro("Preencha email e senha.");
      return;
    }

    setLogando(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    });

    if (error) {
      setErro(error.message);
    }

    setLogando(false);
  }

  async function sair() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      alert(error.message);
    }
  }

  const tela = useMemo(() => {
    if (carregando) {
      return (
        <div style={styles.centerWrap}>
          <div style={styles.loadingCard}>
            <div style={styles.logoBox}>016</div>
            <h1 style={styles.loadingTitle}>TROPA DO NOBRUXO</h1>
            <p style={styles.loadingText}>Carregando sessão...</p>
          </div>
        </div>
      );
    }

    if (!usuario) {
      return (
        <div style={styles.centerWrap}>
          <div style={styles.authShell}>
            <div style={styles.authLeft}>
              <div style={styles.brandRow}>
                <div style={styles.brandBadge}>016</div>
                <div>
                  <div style={styles.brandTitle}>TROPA DO NOBRUXO</div>
                  <div style={styles.brandSub}>painel premium</div>
                </div>
              </div>

              <h1 style={styles.authHeadline}>Acesso restrito</h1>
              <p style={styles.authParagraph}>
                Entre com seu usuário e senha para abrir o painel financeiro.
              </p>

              <div style={styles.authInfoGrid}>
                <div style={styles.infoCard}>
                  <div style={styles.infoLabel}>SEGURANÇA</div>
                  <div style={styles.infoValue}>Login por email</div>
                </div>
                <div style={styles.infoCard}>
                  <div style={styles.infoLabel}>SESSÃO</div>
                  <div style={styles.infoValue}>Persistente</div>
                </div>
              </div>
            </div>

            <div style={styles.authRight}>
              <form onSubmit={entrar} style={styles.formCard}>
                <div style={styles.formEyebrow}>login</div>
                <h2 style={styles.formTitle}>Entrar no painel</h2>

                <label style={styles.label}>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@gmail.com"
                  style={styles.input}
                />

                <label style={styles.label}>Senha</label>
                <input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Sua senha"
                  style={styles.input}
                />

                {erro ? <div style={styles.errorBox}>{erro}</div> : null}

                <button type="submit" style={styles.enterButton} disabled={logando}>
                  {logando ? "Entrando..." : "Entrar"}
                </button>
              </form>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div style={styles.loggedWrap}>
        <div style={styles.topAuthBar}>
          <div style={styles.topAuthLeft}>
            <div style={styles.topAuthBadge}>016</div>
            <div>
              <div style={styles.topAuthTitle}>TROPA DO NOBRUXO</div>
              <div style={styles.topAuthSub}>{usuario.email}</div>
            </div>
          </div>

          <button onClick={sair} style={styles.logoutButton}>
            Sair
          </button>
        </div>

        <PainelInterno />
      </div>
    );
  }, [carregando, usuario, email, senha, erro, logando]);

  return <>{tela}</>;
}

const styles: Record<string, React.CSSProperties> = {
  centerWrap: {
    minHeight: "100vh",
    width: "100%",
    background:
      "radial-gradient(circle at top, rgba(255,215,0,0.14) 0%, rgba(8,8,8,1) 30%, rgba(3,3,3,1) 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    boxSizing: "border-box",
    fontFamily: "Inter, Arial, sans-serif",
    color: "#fff",
  },

  loadingCard: {
    width: "100%",
    maxWidth: 420,
    padding: 32,
    borderRadius: 28,
    background: "linear-gradient(180deg, rgba(18,18,18,0.98), rgba(8,8,8,0.98))",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
    textAlign: "center",
  },

  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    background: "linear-gradient(135deg, #ffd700, #8b6b00)",
    color: "#111",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 18px auto",
    fontSize: 28,
    fontWeight: 900,
  },

  loadingTitle: {
    margin: 0,
    fontSize: 42,
    fontWeight: 900,
    color: "#ffd700",
  },

  loadingText: {
    marginTop: 12,
    color: "#b9b9b9",
    fontSize: 16,
  },

  authShell: {
    width: "100%",
    maxWidth: 1180,
    minHeight: 680,
    display: "grid",
    gridTemplateColumns: "1.1fr 0.9fr",
    borderRadius: 32,
    overflow: "hidden",
    border: "1px solid rgba(255,255,255,0.07)",
    boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
    background: "linear-gradient(180deg, rgba(11,11,11,0.98), rgba(4,4,4,0.98))",
  },

  authLeft: {
    padding: 44,
    background:
      "radial-gradient(circle at top left, rgba(255,215,0,0.14) 0%, rgba(15,15,15,0.98) 40%, rgba(8,8,8,0.98) 100%)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    color: "#fff",
  },

  authRight: {
    padding: 44,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(180deg, rgba(10,10,10,0.98), rgba(4,4,4,0.98))",
  },

  brandRow: {
    display: "flex",
    alignItems: "center",
    gap: 16,
  },

  brandBadge: {
    width: 68,
    height: 68,
    borderRadius: 18,
    background: "linear-gradient(135deg, #ffd700, #8b6b00)",
    color: "#111",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 28,
    fontWeight: 900,
  },

  brandTitle: {
    fontSize: 34,
    fontWeight: 900,
    letterSpacing: 1,
  },

  brandSub: {
    marginTop: 6,
    textTransform: "uppercase",
    color: "#c1aa47",
    letterSpacing: 3,
    fontSize: 12,
  },

  authHeadline: {
    margin: "40px 0 14px 0",
    fontSize: 54,
    lineHeight: 1,
    fontWeight: 900,
  },

  authParagraph: {
    margin: 0,
    maxWidth: 520,
    color: "#c8c8c8",
    fontSize: 18,
    lineHeight: 1.6,
  },

  authInfoGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 16,
    marginTop: 40,
  },

  infoCard: {
    padding: 18,
    borderRadius: 18,
    border: "1px solid rgba(255,255,255,0.08)",
    background: "rgba(255,255,255,0.03)",
  },

  infoLabel: {
    color: "#9f9f9f",
    fontSize: 12,
    letterSpacing: 2,
    textTransform: "uppercase",
    marginBottom: 10,
  },

  infoValue: {
    fontSize: 22,
    fontWeight: 800,
    color: "#fff",
  },

  formCard: {
    width: "100%",
    maxWidth: 420,
    padding: 30,
    borderRadius: 26,
    background: "linear-gradient(180deg, rgba(18,18,18,0.98), rgba(8,8,8,0.98))",
    border: "1px solid rgba(255,255,255,0.08)",
    boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
  },

  formEyebrow: {
    color: "#a98d1c",
    textTransform: "uppercase",
    letterSpacing: 3,
    fontSize: 12,
    marginBottom: 10,
  },

  formTitle: {
    margin: "0 0 24px 0",
    fontSize: 34,
    fontWeight: 900,
    color: "#fff",
  },

  label: {
    display: "block",
    color: "#b9b9b9",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 8,
    marginTop: 12,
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

  enterButton: {
    width: "100%",
    marginTop: 22,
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

  errorBox: {
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    background: "rgba(255,70,70,0.10)",
    border: "1px solid rgba(255,70,70,0.30)",
    color: "#ff9494",
    fontSize: 14,
  },

  loggedWrap: {
    minHeight: "100vh",
    background: "#030303",
  },

  topAuthBar: {
    height: 76,
    padding: "0 24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    background: "rgba(8,8,8,0.96)",
    color: "#fff",
    fontFamily: "Inter, Arial, sans-serif",
  },

  topAuthLeft: {
    display: "flex",
    alignItems: "center",
    gap: 14,
  },

  topAuthBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    background: "linear-gradient(135deg, #ffd700, #8b6b00)",
    color: "#111",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 900,
  },

  topAuthTitle: {
    fontSize: 18,
    fontWeight: 900,
  },

  topAuthSub: {
    color: "#a8a8a8",
    fontSize: 12,
    marginTop: 4,
  },

  logoutButton: {
    padding: "12px 16px",
    borderRadius: 14,
    border: "1px solid rgba(255,255,255,0.10)",
    background: "rgba(255,255,255,0.03)",
    color: "#fff",
    fontWeight: 800,
    cursor: "pointer",
  },
};