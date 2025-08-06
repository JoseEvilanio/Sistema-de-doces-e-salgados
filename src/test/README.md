# Sistema de Testes Abrangente

Este diretório contém uma suíte completa de testes para o sistema de receitas do Sweet Cost Planner.

## 📋 Estrutura de Testes

### 🧪 Testes Unitários
Localização: `src/**/*.test.ts` e `src/**/*.test.tsx`

**Cobertura:**
- ✅ Componentes individuais (RecipeForm, CostCalculator, etc.)
- ✅ Hooks customizados (useEnhancedRecipes, useNotifications, etc.)
- ✅ Serviços e utilitários (costCalculationService, recipeUtils, etc.)
- ✅ Funções de validação e formatação
- ✅ Cálculos de custos e conversões de unidades

**Características:**
- Testes isolados com mocks apropriados
- Cobertura de casos extremos e tratamento de erros
- Validação de acessibilidade
- Testes de performance para funções críticas

### 🔗 Testes de Integração
Localização: `src/test/integration/`

**Cobertura:**
- ✅ Fluxos completos de criação/edição de receitas
- ✅ Integração entre componentes (formulário + calculadora de custos)
- ✅ Interação com hooks de dados
- ✅ Sistemas de notificação e feedback
- ✅ Estados de loading e tratamento de erros

**Características:**
- Testa a interação entre múltiplos componentes
- Simula cenários reais de uso
- Valida fluxos de dados end-to-end
- Testa integração com sistemas de estado

### 🎭 Testes End-to-End (E2E)
Localização: `src/test/e2e/`

**Cobertura:**
- ✅ Jornadas completas do usuário
- ✅ Navegação entre páginas
- ✅ Persistência de dados
- ✅ Cenários de erro e recuperação
- ✅ Responsividade e acessibilidade

**Características:**
- Simula comportamento real do usuário
- Testa fluxos completos da aplicação
- Valida integração com roteamento
- Testa cenários de erro complexos

## 🚀 Como Executar os Testes

### Comandos Básicos

```bash
# Executar todos os testes
npm run test:all

# Executar testes com interface visual
npm run test:ui

# Executar testes em modo watch
npm run test:watch

# Gerar relatório de cobertura
npm run test:coverage
```

### Comandos Específicos

```bash
# Testes unitários apenas
npm run test:unit

# Testes de integração apenas
npm run test:integration

# Testes E2E apenas
npm run test:e2e

# Testes de componentes de receitas
npm run test:recipes

# Testes de serviços
npm run test:services

# Testes de hooks
npm run test:hooks

# Testes de utilitários
npm run test:utils
```

### Comandos Especializados

```bash
# Testes de acessibilidade
npm run test:a11y

# Testes de performance
npm run test:performance

# Análise de qualidade dos testes
npm run test:quality

# Testes para CI/CD
npm run test:ci
```

## 📊 Relatórios e Cobertura

### Relatório Abrangente
Execute `npm run test:all` para gerar um relatório completo que inclui:

- ✅ Resultados de todos os tipos de teste
- ✅ Métricas de cobertura de código
- ✅ Análise de qualidade dos testes
- ✅ Recomendações de melhoria
- ✅ Métricas de performance

### Cobertura de Código
O sistema visa manter:
- **Linhas:** > 80%
- **Funções:** > 85%
- **Branches:** > 75%
- **Statements:** > 80%

### Localização dos Relatórios
- `coverage/` - Relatórios de cobertura HTML
- `test-results/` - Relatórios JSON e XML
- `test-results/latest-report.json` - Último relatório executado

## 🛠️ Configuração e Setup

### Arquivos de Configuração
- `vitest.config.ts` - Configuração principal do Vitest
- `src/test/setup.ts` - Setup global dos testes
- `src/test/utils.ts` - Utilitários e helpers para testes

### Mocks e Fixtures
- Mocks do Supabase para testes offline
- Dados de teste realistas
- Simulação de cenários de erro
- Mocks de componentes complexos

## 📝 Padrões de Teste

### Estrutura de Teste
```typescript
describe('ComponentName', () => {
  describe('Rendering', () => {
    it('should render with required props', () => {
      // Teste de renderização básica
    });
  });

  describe('User Interactions', () => {
    it('should handle user input correctly', () => {
      // Teste de interações
    });
  });

  describe('Error Handling', () => {
    it('should handle errors gracefully', () => {
      // Teste de tratamento de erros
    });
  });

  describe('Accessibility', () => {
    it('should be accessible', () => {
      // Teste de acessibilidade
    });
  });
});
```

### Convenções de Nomenclatura
- Arquivos de teste: `*.test.ts` ou `*.test.tsx`
- Testes unitários: Junto com o código fonte
- Testes de integração: `src/test/integration/`
- Testes E2E: `src/test/e2e/`

### Boas Práticas
- ✅ Testes independentes e isolados
- ✅ Nomes descritivos e claros
- ✅ Setup e cleanup adequados
- ✅ Mocks apropriados
- ✅ Cobertura de casos extremos
- ✅ Testes de acessibilidade
- ✅ Validação de performance

## 🔍 Debugging e Troubleshooting

### Executar Testes Específicos
```bash
# Executar um arquivo específico
npx vitest run src/components/recipes/RecipeForm.test.tsx

# Executar testes que correspondem a um padrão
npx vitest run --grep "cost calculation"

# Executar em modo debug
npx vitest run --inspect-brk
```

### Logs e Debugging
- Use `console.log` temporariamente para debugging
- Utilize o `--reporter=verbose` para mais detalhes
- Interface visual com `npm run test:ui`

### Problemas Comuns
1. **Testes lentos:** Verifique mocks e timeouts
2. **Falhas intermitentes:** Problemas de timing ou estado compartilhado
3. **Cobertura baixa:** Identifique código não testado
4. **Mocks não funcionando:** Verifique a configuração de mocks

## 📈 Métricas e Qualidade

### Métricas Acompanhadas
- Taxa de aprovação dos testes
- Cobertura de código
- Tempo de execução dos testes
- Número de testes por categoria
- Qualidade dos testes (complexidade, manutenibilidade)

### Metas de Qualidade
- ✅ Taxa de aprovação: 100%
- ✅ Cobertura de linhas: > 80%
- ✅ Tempo de execução: < 30s para suite completa
- ✅ Testes por funcionalidade: Mínimo 3 (unitário, integração, E2E)

## 🚀 Integração Contínua

### Pipeline de Testes
1. **Lint e Type Check**
2. **Testes Unitários**
3. **Testes de Integração**
4. **Testes E2E**
5. **Relatório de Cobertura**
6. **Análise de Qualidade**

### Critérios de Aprovação
- Todos os testes devem passar
- Cobertura mínima deve ser atingida
- Sem regressões de performance
- Padrões de qualidade mantidos

## 🤝 Contribuindo

### Adicionando Novos Testes
1. Identifique a categoria apropriada
2. Siga os padrões estabelecidos
3. Inclua testes de casos extremos
4. Adicione testes de acessibilidade
5. Documente comportamentos complexos

### Mantendo Testes
- Atualize testes quando a funcionalidade mudar
- Remova testes obsoletos
- Refatore testes duplicados
- Mantenha mocks atualizados

---

## 📚 Recursos Adicionais

- [Documentação do Vitest](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [Guia de Acessibilidade](https://www.w3.org/WAI/WCAG21/quickref/)
- [Padrões de Teste React](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)

---

**Última atualização:** Dezembro 2024  
**Versão:** 1.0.0  
**Cobertura atual:** 85%+ (meta: 90%)