# Sweet Cost Planner 🧁

Sistema completo para gestão de custos de confeitaria com integração real ao Supabase.

## 🎯 Funcionalidades Principais

### ✅ Sistema de Custos Integrado
- **Calculadora de Custos**: Cálculos em tempo real com dados reais do Supabase
- **Análise de Rentabilidade**: Gráficos interativos de custos vs receitas
- **Exportação de Relatórios**: Relatórios CSV profissionais
- **Monitoramento de Performance**: Otimizações para grandes volumes de dados

### 🧮 Calculadora Avançada
- Seleção de receitas reais do usuário
- Cálculo automático por lotes
- Configuração de margem de lucro
- Debounce inteligente (300ms-500ms)
- Estados de loading/erro/vazio

### 📊 Análises Visuais
- **Gráfico de Barras**: Custo vs Receita vs Lucro
- **Gráfico de Pizza**: Distribuição por faixa de custo  
- **Gráfico de Linha**: Tendência de margem por custo
- Tooltips customizados com formatação brasileira

### 📈 Tabela de Análise
- Listagem de receitas com ordenação
- Virtualização para listas grandes (20+ itens)
- Badges coloridos para margens
- Carregamento progressivo

### 📄 Relatórios Profissionais
- Resumo executivo com estatísticas
- Análise detalhada por receita
- Distribuição por faixa de custo
- Recomendações automáticas
- Encoding UTF-8 para Excel

## 🛡️ Robustez e Performance

### Tratamento de Erros
- Retry automático com backoff exponencial
- Estados específicos para diferentes cenários
- Feedback visual durante recuperação
- ErrorBoundary para captura de erros não tratados

### Otimizações de Performance
- Debouncing em inputs críticos
- Memoização de cálculos pesados
- Virtualização de listas grandes
- React.memo em componentes principais
- Monitoramento de performance em desenvolvimento

## 🏗️ Arquitetura

```
src/
├── components/costs/           # Sistema de custos
│   ├── CostCalculator.tsx     # Calculadora principal
│   ├── CostSummaryCards.tsx   # Cards de resumo
│   ├── CostAnalysisTable.tsx  # Tabela de análise
│   ├── ProfitabilityChart.tsx # Gráficos interativos
│   ├── ExportReportDialog.tsx # Exportação
│   └── ErrorStates.tsx        # Estados de erro
├── hooks/                     # Hooks especializados
│   ├── useRecipeCosts.ts      # Cálculos de custos
│   ├── useReportExport.ts     # Exportação
│   ├── useRetryQuery.ts       # Retry automático
│   └── usePerformance.ts      # Otimizações
└── services/
    └── reportExportService.ts # Geração de relatórios
```

## 📚 Documentação

- [📖 Documentação Completa](./INTEGRACAO_CUSTOS_REAIS.md)
- [📝 Changelog](./CHANGELOG_CUSTOS.md)  
- [👨‍💻 Guia do Desenvolvedor](./GUIA_DESENVOLVEDOR_CUSTOS.md)

## Project info

**URL**: https://lovable.dev/projects/32e5b737-d789-4684-984f-f614f8b8a244

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/32e5b737-d789-4684-984f-f614f8b8a244) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## 🚀 Tecnologias Utilizadas

### Frontend
- **React 18** - Hooks, Suspense, Concurrent Features
- **TypeScript** - Type safety e melhor DX
- **Vite** - Build tool rápido
- **Tailwind CSS** - Styling utilitário
- **shadcn/ui** - Componentes acessíveis

### Backend & Dados
- **Supabase** - Backend as a Service
- **PostgreSQL** - Banco de dados relacional
- **Tanstack Query** - State management e cache

### Gráficos & Visualização
- **Recharts** - Gráficos interativos
- **Lucide React** - Ícones consistentes

### Performance & Qualidade
- **React.memo** - Otimização de re-renders
- **Debouncing** - Otimização de inputs
- **Virtualização** - Listas grandes
- **Error Boundaries** - Captura de erros

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/32e5b737-d789-4684-984f-f614f8b8a244) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/tips-tricks/custom-domain#step-by-step-guide)
