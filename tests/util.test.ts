import { describe, it, expect, vi } from "vitest";
import { fetchComRetry } from "@/ingest/http";
import { anosDesde, baixarJson, lerArgumentosIngestao, lotes } from "@/ingest/util";

vi.mock("@/ingest/http", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/ingest/http")>()),
  fetchComRetry: vi.fn(),
}));

describe("baixarJson", () => {
  it("baixarJson não rotula falha de rede como JSON inválido", async () => {
    const falhaDeRede = new TypeError("fetch failed");
    vi.mocked(fetchComRetry).mockRejectedValue(falhaDeRede);

    const erro = await baixarJson("https://exemplo.invalido/eventos.json").catch((e: unknown) => e);

    expect(erro).toBe(falhaDeRede);
    expect(String(erro)).not.toMatch(/JSON inválido/);
  });
});

describe("lerArgumentosIngestao", () => {
  it("mantém todas as tarefas quando não há --desde", () => {
    expect(lerArgumentosIngestao(["deputados", "senadores"], 2026)).toEqual({
      tarefas: ["deputados", "senadores"],
      anos: [2026],
    });
  });

  it("lê --desde em qualquer posição", () => {
    expect(lerArgumentosIngestao(["--desde", "2024", "camara:votacoes"], 2026)).toEqual({
      tarefas: ["camara:votacoes"],
      anos: [2024, 2025, 2026],
    });
    expect(lerArgumentosIngestao(["camara:votacoes", "--desde", "2025"], 2026).tarefas).toEqual(["camara:votacoes"]);
  });

  it("sem argumentos: todas as tarefas, ano corrente", () => {
    expect(lerArgumentosIngestao([], 2026)).toEqual({ tarefas: [], anos: [2026] });
  });

  it("recusa ano inválido e opção desconhecida", () => {
    expect(() => lerArgumentosIngestao(["--desde"], 2026)).toThrow(/--desde inválido/);
    expect(() => lerArgumentosIngestao(["--desde", "abc"], 2026)).toThrow(/--desde inválido/);
    expect(() => lerArgumentosIngestao(["--desde", "2030"], 2026)).toThrow(/--desde inválido/);
    expect(() => lerArgumentosIngestao(["--anos", "2"], 2026)).toThrow(/desconhecida/);
  });
});

describe("anosDesde e lotes", () => {
  it("gera anos e lotes", () => {
    expect(anosDesde(2023, 2025)).toEqual([2023, 2024, 2025]);
    expect([...lotes([1, 2, 3, 4, 5], 2)]).toEqual([[1, 2], [3, 4], [5]]);
  });
});
