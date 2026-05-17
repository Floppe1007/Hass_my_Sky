import { fetchConfig, fetchWeather, fetchChores, addChore, toggleChore, deleteChore } from "../ha-api";

const mockFetch = jest.fn();
global.fetch = mockFetch;

beforeEach(() => mockFetch.mockReset());

test("fetchConfig returns parsed config", async () => {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => ({ persons: [], weather_entity: "weather.home" }),
  });
  const config = await fetchConfig();
  expect(config.weather_entity).toBe("weather.home");
  expect(mockFetch).toHaveBeenCalledWith("/api/familienkalender/config");
});

test("fetchWeather returns temperature and condition", async () => {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => ({ temperature: 22, condition: "sunny" }),
  });
  const weather = await fetchWeather();
  expect(weather.temperature).toBe(22);
  expect(weather.condition).toBe("sunny");
});

test("fetchChores returns array", async () => {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => [{ id: "1", title: "Test", completed: false, person_id: "mama", created_at: "" }],
  });
  const chores = await fetchChores();
  expect(chores).toHaveLength(1);
});

test("addChore posts correct body", async () => {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => ({ id: "new", person_id: "mama", title: "Neu", completed: false, created_at: "" }),
  });
  await addChore("mama", "Neu");
  const [url, opts] = mockFetch.mock.calls[0];
  expect(url).toBe("/api/familienkalender/chores");
  expect(JSON.parse(opts.body)).toEqual({ person_id: "mama", title: "Neu" });
});

test("toggleChore sends PATCH", async () => {
  mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ id: "1", completed: true }) });
  await toggleChore("1");
  expect(mockFetch).toHaveBeenCalledWith("/api/familienkalender/chores/1", { method: "PATCH" });
});

test("deleteChore sends DELETE", async () => {
  mockFetch.mockResolvedValueOnce({ ok: true });
  await deleteChore("1");
  expect(mockFetch).toHaveBeenCalledWith("/api/familienkalender/chores/1", { method: "DELETE" });
});

test("fetchConfig throws on non-ok response", async () => {
  mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
  await expect(fetchConfig()).rejects.toThrow();
});
