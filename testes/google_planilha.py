#!/usr/bin/env python3
"""Ajudante do teste do Google (testes/google.e2e.mjs): faz numa planilha o que a pessoa faria no Google Planilhas.

  ler <arquivo.xlsx>                     devolve em JSON as linhas de Vendas, Recebi, Clientes e Produtos
  editar <entrada> <saida> <mudancas>    aplica as mudanças (JSON):
      ["por", "Aba", "E5", valor]        escreve numa célula (valor "data:AAAA-MM-DD" vira data)
      ["limpar", "Aba", linha]           apaga o conteúdo da linha (colunas B a Q)
      ["apagar", "Aba", linha]           apaga a linha inteira (as de baixo sobem)
"""
import datetime
import json
import sys

import openpyxl

COLS = {'Vendas': 'BCDEFHJK', 'Recebi': 'BCDEFG', 'Acertos': 'BCDEFG', 'Clientes': 'BCDK', 'Produtos': 'BCDELQ'}


def valor(v):
    if isinstance(v, datetime.datetime):
        return v.date().isoformat()
    return v


def ler(arq):
    wb = openpyxl.load_workbook(arq)
    out = {}
    for aba, cols in COLS.items():
        ws = wb[aba]
        linhas = []
        for r in range(5, 400):
            o = {c: valor(ws[f'{c}{r}'].value) for c in cols}
            chave = 'B' if aba in ('Clientes', 'Produtos') else 'C'
            if o[chave] not in (None, ''):
                o['linha'] = r
                linhas.append(o)
        out[aba] = linhas
    out['ocultas'] = {aba: [k for k, d in wb[aba].column_dimensions.items() if d.hidden] for aba in COLS}
    out['C37'] = wb['Início']['C37'].value
    return out


def editar(ent, sai, mudancas):
    wb = openpyxl.load_workbook(ent)
    for m in mudancas:
        ws = wb[m[1]]
        if m[0] == 'por':
            v = m[3]
            if isinstance(v, str) and v.startswith('data:'):
                v = datetime.datetime.fromisoformat(v[5:])
            ws[m[2]] = v
        elif m[0] == 'limpar':
            for c in 'BCDEFGHIJKLMNOPQ':
                ws[f'{c}{m[2]}'] = None
        elif m[0] == 'apagar':
            ws.delete_rows(m[2])
    wb.save(sai)


if __name__ == '__main__':
    if sys.argv[1] == 'ler':
        print(json.dumps(ler(sys.argv[2]), ensure_ascii=False, default=str))
    else:
        editar(sys.argv[2], sys.argv[3], json.loads(sys.argv[4]))
        print('{}')
