# 💰 Finance Dashboard

Dashboard financeiro pessoal local — dark mode, visual de produto real.

## 🚀 Como usar

**Pré-requisito**: [Node.js](https://nodejs.org) instalado (versão 14 ou superior)

1. **Abra a pasta** onde você extraiu os arquivos
2. **Clique 2x** em `Iniciar Dashboard.bat`
3. O navegador abre automaticamente em `http://localhost:3847`

Pronto. Sem instalação de dependências, sem configuração.

---

## 📁 Estrutura

```
finance-dashboard/
├── Iniciar Dashboard.bat   ← Execute este arquivo
├── server.js               ← Servidor Node.js local
├── data/
│   └── finance.json        ← Seus dados (criado automaticamente)
└── public/
    ├── index.html
    ├── css/style.css
    └── js/app.js
```

## 💾 Dados

- Todos os dados são salvos em `data/finance.json`
- Faça backup desse arquivo para guardar seus registros
- Para resetar, delete o arquivo — ele será recriado com dados de exemplo

## 🛑 Para encerrar

Feche a janela do terminal ou pressione `Ctrl+C` nela.

---

*Desenvolvido como solução local, leve e sem dependências.*
