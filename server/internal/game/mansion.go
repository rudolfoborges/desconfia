package game

import "slices"

// A mansão: enigmas, caminhos do assassino e começo da partida.
// A planta fica em mansion_house.go, os textos dos enigmas em mansion_mystery.go e o crime em mansion_crime.go.

var mansion = Scenario{
	ID:   "mansao",
	Name: "A mansão",
	Puzzles: []Puzzle{
		{ID: puzzleClock, Label: "Relógio", Clues: "cartas",
			Goal: "Descubram nas cartas dos quartos a que horas o relógio do hall parou. Um segura a alavanca e outro acerta os ponteiros."},
		{ID: puzzleSafe, Label: "Cofre", Clues: "livros",
			Goal: "Achem os livros com número e abram o cofre da biblioteca. O quadro do poema dá a ordem."},
		{ID: puzzleWires, Label: "Luz", Needs: []string{puzzleClock},
			Goal: "Desçam ao porão pela cozinha e religuem a luz, com uma pessoa em cada quadro."},
		{ID: puzzleChest, Label: "Arca", Clues: "rabiscos", Needs: []string{puzzleSafe, puzzleWires},
			Goal: "Achem os rabiscos nas paredes e abram a arca do sótão, na ordem dos números."},
	},
	Questions: mansionQuestions,
	Clues:     mansionClues,
	house:     mansionHouse(),
	doors: map[string][]string{
		"porta-porao": {puzzleClock},
		"porta-sotao": {puzzleSafe, puzzleWires},
	},
	spawns: on(0, 6, 7.6, 7.4, 7.2, 4.6, 7.2, 6.8, 6.2, 5.2, 8.8, 3.4, 7.8),
	routes: mansionRoutes,
	closetFronts: map[string]Vec{
		"armario-1": {10.4, 6.95, 0}, "armario-2": {13.6, 7.95, 0}, "armario-3": {12, 11.4, 0},
		"armario-4": {1.6, 15.95, 0}, "armario-5": {22.4, 17.55, 0},
		"armario-6": {6.4, 5.95, 1}, "armario-7": {14.6, 6.15, 1},
	},
	slots:   mansionSlots(),
	bells:   slices.Concat(strayBookSlots, countessSlots, generalSlots),
	circle:  Circle{Vec{6.2, 7.5, 0}, 1.6},
	mystery: mansionMystery,
}

// on monta uma lista de pontos de um andar a partir de pares x, z.
func on(f int, xz ...float64) []Vec {
	out := make([]Vec, 0, len(xz)/2)
	for i := 0; i < len(xz); i += 2 {
		out = append(out, Vec{xz[i], xz[i+1], f})
	}
	return out
}

func join(parts ...[]Vec) []Vec {
	var out []Vec
	for _, p := range parts {
		out = append(out, p...)
	}
	return out
}

var mansionRoutes = []Route{
	{ID: "corredor", Path: on(0, 0.8, 11.4, 6, 11.4, 6, 8.8, 2.4, 7.2, 2.4, 2.4, 6.6, 2.7, 8, 5, 12, 5,
		14, 5, 14, 1.9, 19.2, 1.9, 19.2, 5, 18, 8.6, 18, 11.4, 23.2, 11.4)},
	{ID: "lareira", Path: on(0, 1.1, 6, 2.4, 7.2, 6, 8.8, 6, 11.4, 4, 11.4, 4, 14.3, 2.2, 14.3, 2.2, 18.2,
		8, 18.2, 9.4, 16.4, 12.6, 16.4, 13.6, 17.4, 18.2, 17.4, 18.6, 14.8, 23.2, 15.6)},
	{ID: "escada", Path: join(
		on(1, 0.9, 2.9, 6.4, 2.9, 12.6, 2.9, 12.6, 1),
		on(0, 6.7, 1, 6.6, 2.7, 8, 5, 6, 8.8, 6, 11.4, 15, 11.4, 15, 14.6, 18.6, 14.8, 23.2, 15.6))},
	{ID: "cozinha", Path: join(
		on(0, 23.2, 15.6, 18.6, 14.8, 15, 14.6, 15, 11.4, 6, 11.4, 6, 8.8, 8, 5, 6.6, 2.7, 6.7, 1),
		on(1, 12.6, 1, 12.6, 2.9, 10.5, 2.9, 10.5, 8.3, 10.5, 2.9, 3.8, 2.9, 3.8, 6.5, 4.4, 10.6, 3.8, 6.5, 3.8, 2.9, 0.9, 2.9))},
	{ID: "janela", Path: on(1, 22.6, 11.6, 20, 10.8, 20.2, 7, 16.8, 6.5, 16.8, 2.9, 10.5, 2.9, 10.5, 8.3, 10.5, 2.9,
		3.8, 2.9, 3.8, 6.5, 4.4, 10.6, 3.8, 6.5, 3.8, 2.9, 0.9, 2.9)},
	{ID: "porao", Needs: "porta-porao", Path: join(
		on(-1, 22.7, 9, 22.2, 11, 18.4, 11.2, 15.2, 11.4, 15.2, 17, 10, 17, 10, 9.4, 16, 9.4, 19.4, 13.6, 20, 16.2, 22.6, 16.6, 22.6, 19),
		on(0, 16.2, 19, 15.6, 17.5, 18.3, 17.4, 18.6, 14.8, 15, 14.6, 15, 11.4, 0.8, 11.4))},
	{ID: "sotao", Needs: "porta-sotao", Path: join(
		on(2, 9.2, 8.6, 9.6, 4, 13.2, 3.2, 17.6, 3.2, 18, 5.9, 22.8, 5.2, 22.8, 1),
		on(1, 16.6, 1, 16.8, 2.9, 16.8, 6.5, 15.4, 8.7, 16, 10.8, 20, 10.8, 20.2, 7, 16.8, 6.5, 16.8, 2.9, 12.6, 2.9, 12.6, 1),
		on(0, 6.7, 1, 6.6, 2.7, 8, 5, 6, 8.8, 6, 11.4, 0.8, 11.4))},
}
