# 🚀 Inicialização do Sistema - Sweet Cost Planner

## 📋 Pré-requisitos

Antes de inicializar o sistema, certifique-se de ter:

- ✅ **Node.js** (versão 18 ou superior)
- ✅ **npm** ou **yarn**
- ✅ **Conta no Supabase** com projeto criado
- ✅ **Acesso ao painel do Supabase**

## 🔧 Passo 1: Configuração do Banco de Dados

### **Opção A - Via Painel do Supabase (RECOMENDADO)**

1. **Acesse o SQL Editor:**
   ```
   https://supabase.com/dashboard/project/axichcfsgzvzilrnowjl/sql
   ```

2. **Execute o Script Completo:**
   - Copie todo o conteúdo do arquivo `SETUP_COMPLETO_BANCO.sql`
   - Cole no SQL Editor
   - Clique em "Run" para executar

3. **Verifique a Criação:**
   - Vá para "Table Editor"
   - Confirme que as seguintes tabelas foram criadas:
     - `recipe_categories`
     - `ingredients`
     - `recipes`
     - `recipe_ingredients`
     - `recipe_history`
     - `recipe_ratings`
     - `shopping_lists`
     - `shopping_list_items`
     - `production_plans`
     - `production_plan_items`

### **Opção B - Via Supabase CLI**

```bash
# 1. Instalar Supabase CLI (se não tiver)
npm install -g supabase

# 2. Fazer login
supabase auth login

# 3. Vincular projeto
supabase link --project-ref axichcfsgzvzilrnowjl

# 4. Aplicar migrações
supabase db push
```

## 🚀 Passo 2: Inicialização da Aplicação

### **1. Instalar Dependências**

```bash
# Navegar para o diretório do projeto
cd sweet-cost-planner-main

# Instalar dependências
npm install
```

### **2. Verificar Dependências Específicas**

Se houver erros, instale as dependências específicas:

```bash
# Dependências para performance
npm install react-window @types/react-window
npm install lru-cache
npm install lodash-es @types/lodash-es

# Dependências do Supabase
npm install @supabase/supabase-js

# Dependências de UI
npm install @tanstack/react-query
npm install sonner
```

### **3. Iniciar o Servidor de Desenvolvimento**

```bash
# Comando para inicializar
npm run dev
```

### **4. Acessar a Aplicação**

A aplicação estará disponível em:
```
http://localhost:8080
```

## 🔐 Passo 3: Configuração de Autenticação

### **1. Configurar Provedores de Auth no Supabase**

1. Acesse: `https://supabase.com/dashboard/project/axichcfsgzvzilrnowjl/auth/providers`

2. **Habilitar Email/Password:**
   - Ative "Enable email confirmations" se desejar
   - Configure "Site URL" para `http://localhost:8080`

3. **Configurar URLs de Redirecionamento:**
   - Adicione `http://localhost:8080` nas URLs permitidas
   - Para produção, adicione sua URL de produção

### **2. Configurar Políticas de Email (Opcional)**

1. Vá para "Auth" > "Email Templates"
2. Personalize os templates de email se necessário

## 📊 Passo 4: Verificação do Sistema

### **1. Teste de Conectividade**

Ao acessar a aplicação, você deve ver:
- ✅ Página de login/cadastro
- ✅ Sem erros no console do navegador
- ✅ Banner de configuração do banco NÃO deve aparecer

### **2. Teste de Funcionalidades**

1. **Criar Conta:**
   - Registre um novo usuário
   - Confirme o email (se habilitado)

2. **Testar Gestão de Estoque:**
   - Acesse `/stock`
   - Adicione um ingrediente
   - Edite o preço de um ingrediente

3. **Testar Receitas:**
   - Acesse `/receitas`
   - Crie uma nova receita
   - Adicione ingredientes à receita

## 🛠️ Comandos Úteis

### **Desenvolvimento**
```bash
# Iniciar servidor de desenvolvimento
npm run dev

# Build para produção
npm run build

# Preview da build de produção
npm run preview

# Verificar tipos TypeScript
npm run type-check
```

### **Banco de Dados**
```bash
# Verificar status do Supabase
supabase status

# Ver logs do banco
supabase logs

# Reset do banco (CUIDADO!)
supabase db reset
```

## 🔍 Solução de Problemas

### **Erro: "relation does not exist"**
- Execute o script `SETUP_COMPLETO_BANCO.sql` no painel do Supabase
- Verifique se todas as tabelas foram criadas

### **Erro: "Invalid API key"**
- Verifique as credenciais em `src/integrations/supabase/client.ts`
- Confirme que o projeto está ativo no Supabase

### **Erro: "Permission denied"**
- Verifique se as políticas RLS foram criadas corretamente
- Confirme que o usuário está autenticado

### **Erro de Dependências**
```bash
# Limpar cache e reinstalar
rm -rf node_modules package-lock.json
npm install
```

### **Erro de Build**
```bash
# Verificar erros de TypeScript
npm run type-check

# Build com logs detalhados
npm run build -- --debug
```

## 📁 Estrutura do Projeto

```
sweet-cost-planner-main/
├── src/
│   ├── components/          # Componentes React
│   ├── pages/              # Páginas da aplicação
│   ├── hooks/              # Hooks customizados
│   ├── services/           # Serviços de API
│   ├── types/              # Tipos TypeScript
│   ├── utils/              # Utilitários
│   └── integrations/       # Integrações (Supabase)
├── supabase/
│   ├── migrations/         # Migrações do banco
│   └── config.toml         # Configuração do Supabase
├── public/                 # Arquivos estáticos
└── docs/                   # Documentação
```

## 🎯 Próximos Passos

Após a inicialização bem-sucedida:

1. **Personalizar Categorias:**
   - Acesse a gestão de categorias
   - Adicione/edite categorias conforme necessário

2. **Importar Ingredientes:**
   - Use a funcionalidade de importação em lote
   - Ou adicione ingredientes manualmente

3. **Criar Primeiras Receitas:**
   - Comece com receitas simples
   - Teste o cálculo de custos

4. **Configurar Produção:**
   - Configure para produção quando necessário
   - Atualize URLs e configurações

## 📞 Suporte

Se encontrar problemas:

1. **Verifique os logs do navegador** (F12 > Console)
2. **Consulte a documentação** nos arquivos `.md`
3. **Verifique o status do Supabase** no painel
4. **Teste com dados simples** primeiro

---

## ✅ Checklist de Inicialização

- [ ] Banco de dados configurado (tabelas criadas)
- [ ] Dependências instaladas (`npm install`)
- [ ] Servidor iniciado (`npm run dev`)
- [ ] Aplicação acessível (http://localhost:8080)
- [ ] Autenticação funcionando
- [ ] Teste de CRUD básico realizado
- [ ] Sem erros no console

**🎉 Sistema pronto para uso!**