<div align="center">
  <img src="./public/logo-ipm.png" alt="Logo da Igreja" height="72" />
  <h1>📸 Galeria de Fotos & Vídeos para Igrejas</h1>
  <p>
    Uma galeria pública, elegante e gratuita conectada diretamente ao <strong>Google Drive</strong> — feita para que os membros da igreja vejam e baixem fotos e vídeos dos cultos e eventos sem precisar acessar pastas do Drive.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16-006837?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-006837?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Google_Drive_API-v3-004d29?style=for-the-badge&logo=googledrive&logoColor=white" alt="Google Drive API" />
    <img src="https://img.shields.io/badge/Deploy-Vercel_Free-006837?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
  </p>
</div>

---

## ✨ Prévia Visual (Ilustrativa)

> Interface clara e acolhedora inspirada nos tons institucionais (`#006837`), com plano de fundo suave, filtros por evento e grade Masonry que respeita a proporção original de cada foto.

<table>
  <tr>
    <td align="center">
      <img src="https://images.unsplash.com/photo-1510590337019-5ef8d3d32116?auto=format&fit=crop&w=800&q=80" alt="Louvor e Adoração" width="380" />
      <br />
      <sub><strong>Cultos & Louvor</strong> • Fotos em proporção original</sub>
    </td>
    <td align="center">
      <img src="https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=800&q=80" alt="Comunhão da Igreja" width="380" />
      <br />
      <sub><strong>Confraternizações</strong> • Seleção múltipla para download</sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=800&q=80" alt="Encontro de Jovens" width="380" />
      <br />
      <sub><strong>Mocidade & Retiros</strong> • Organização automática por subpastas</sub>
    </td>
    <td align="center">
      <img src="https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80" alt="Coral e Música" width="380" />
      <br />
      <sub><strong>Cantatas & Eventos</strong> • Player de vídeo integrado</sub>
    </td>
  </tr>
</table>

---

## 🚀 Funcionalidades

- **Zero complicação para os membros**: basta abrir o link do site — ninguém precisa fazer login ou navegar em pastas do Google Drive.
- **Eventos automáticos por subpastas**: crie subpastas dentro da pasta principal do Drive (ex: `Culto de Domingo`, `Cantata de Natal`, `Retiro de Jovens`) e elas aparecem automaticamente como filtros no topo.
- **Filtro múltiplo + Todos os eventos**: mostra todas as mídias por padrão; clique em um ou mais eventos para filtrar, ou desmarque para ver tudo.
- **Formato e tamanho original**: layout *Masonry* que preserva fotos verticais (retrato) e horizontais (paisagem) sem cortes.
- **Seleção em lote para download**: marque várias fotos com o checkbox e baixe todas de uma vez.
- **Lightbox em tela cheia**: visualização em alta resolução, navegação por setas/teclado e player embed para vídeos.
- **Paginação inteligente**: divide automaticamente de 20 em 20 itens quando o álbum cresce.
- **Cache de 1 minuto**: protege sua cota da Google Drive API mantendo o site rápido.

---

## 🛠️ Como usar na sua igreja (100% Gratuito)

### 1. Prepare a pasta no Google Drive
1. Crie uma pasta principal no Google Drive (ex: `Galeria da Igreja`).
2. Clique com o botão direito → **Compartilhar** → **Acesso geral** → altere para **Qualquer pessoa com o link** (papel: **Leitor**).
3. Dentro dela, crie subpastas para cada evento e suba as fotos e vídeos normalmente.
4. Copie o link da pasta principal (ou apenas o ID da URL).

### 2. Gere uma Google API Key
1. Acesse o [Google Cloud Console](https://console.cloud.google.com/) e crie um projeto.
2. Vá em **APIs e Serviços → Biblioteca**, busque por **Google Drive API** e clique em **Ativar**.
3. Vá em **APIs e Serviços → Credenciais → + Criar credenciais → Chave de API**.
4. *(Recomendado)* Restrinja a chave para acessar apenas a **Google Drive API**.

### 3. Personalize com a identidade da sua igreja
Substitua os arquivos na pasta `public/`:
- `public/logo-ipm.png` → logo da sua igreja
- `public/bg-igreja.jpg` → foto suave de fundo da sua igreja

### 4. Faça o deploy gratuito na Vercel
1. Faça um **Fork** deste repositório para o seu GitHub.
2. Importe o projeto na [Vercel](https://vercel.com/).
3. Em **Settings → Environment Variables**, adicione:

| Variável | Descrição | Exemplo |
| :--- | :--- | :--- |
| `GOOGLE_API_KEY` | Chave da Google Drive API | `AIzaSy...` |
| `GOOGLE_DRIVE_FOLDER_ID` | Link completo ou ID da pasta principal | `https://drive.google.com/drive/folders/1AbC...` |

4. Clique em **Deploy** e compartilhe o link final com a igreja!

---

## 💻 Rodando localmente

```bash
git clone https://github.com/rgerios/gallerychurch.git
cd gallerychurch
npm install
```

Crie um arquivo `.env.local` na raiz:

```env
GOOGLE_API_KEY=sua_chave_aqui
GOOGLE_DRIVE_FOLDER_ID=link_ou_id_da_pasta
```

Inicie o servidor:

```bash
npm run dev
```

Acesse `http://localhost:3000`.

---

<div align="center">
  <sub>Desenvolvido para servir a igreja local • Sinta-se livre para usar, adaptar e compartilhar 💚</sub>
</div>
