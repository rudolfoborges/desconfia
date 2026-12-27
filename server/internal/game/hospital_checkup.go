package game

import (
	"fmt"
	"slices"
)

// A provisional plot to try the hospital in blocks: four puzzles that already exist, in the places the final plots will use.
// It never goes to the live game. The real plots take its place.

var checkupPlot = Plot{
	ID:   "checkup",
	Name: "Exame de rotina",
	Puzzles: []Puzzle{
		{ID: puzzleWake, Label: "Pacientes", Clues: "pacientes",
			Goal: "Só quem está no painel da recepção vê qual paciente chamou. Os outros correm para acordar a cama certa."},
		{ID: puzzleCandles, Label: "Velas", Clues: "velas",
			Goal: "A luz do hospital foi cortada em 1994. Deixem todas as velas acesas ao mesmo tempo: cada uma dura menos de um minuto."},
		{ID: puzzleLoad, Label: "Maca", Needs: []string{puzzleWake},
			Goal: "Dois levam a encomenda do subsolo até o refeitório, juntos e sem correr. Torçam para ninguém espirrar."},
		{ID: puzzleWires, Label: "Gerador", Needs: []string{puzzleCandles, puzzleLoad},
			Goal: "Um quadro de luz na diretoria e outro no gerador. Cada um vê a chave que o outro precisa puxar."},
	},
	doors: map[string][]string{
		"door-basement": {puzzleWake},
		"door-upper":    {puzzleCandles},
	},
	Questions: []Question{
		{ID: "quem", Label: "Quem", Options: []string{"o cirurgião", "a enfermeira-chefe", "o anestesista", "a recepcionista", "o estagiário", "o paciente do quarto 3"}},
		{ID: "onde", Label: "Onde", Options: []string{"na recepção", "na farmácia", "no refeitório", "na enfermaria", "na lavanderia", "no arquivo morto"}},
		{ID: "como", Label: "Como", Options: []string{"com uma maca sem freio", "com um termômetro gigante", "com gesso no corpo inteiro", "com gelatina vencida", "com chá de espera", "com letra ilegível"}},
	},
	Clues: []Clue{
		{ID: "wristband", Label: "Pulseira", Puzzle: puzzleWake, Question: "quem", clears: true,
			text: "Escrito na pulseira: \"já tiveram alta %s.\n\nSobraram os que pagaram adiantado\"."},
		{ID: "ticket-7", Label: "Senha 7", Puzzle: puzzleWake, Question: "onde",
			text: "No verso da senha: \"seu atendimento será em um destes lugares: %s.\n\nTempo de espera: 32 anos\"."},
		{ID: "prescription", Label: "Receita", Puzzle: puzzleCandles, Question: "como", clears: true,
			text: "Dá para ler só o fim: \"suspender %s.\n\nO paciente reclamou, e com razão\"."},
		{ID: "chart", Label: "Prontuário", Puzzle: puzzleCandles, Question: "quem",
			text: "No prontuário: \"só um destes tem hora marcada para a meia-noite: %s.\n\nTrazer a carteirinha\"."},
		{ID: "tag", Label: "Etiqueta", Puzzle: puzzleLoad, Question: "onde", clears: true,
			text: "Colada na encomenda: \"não vai ser %s.\n\nLá acabou o papel-toalha\"."},
		{ID: "xray", Label: "Radiografia", Puzzle: puzzleLoad, Question: "como",
			text: "Rabiscado no canto da chapa: \"o tratamento é um destes: %s.\n\nO convênio não cobre\"."},
	},
	Letter:  "caldeirao",
	slots:   hospitalCandles,
	mystery: checkupMystery,
	Objects: slices.Clone([]Object{
		place(0, kindKeys, kindKeys, "o painel de chamada", 8.3, 1.5, 4.4),
		place(0, kindStand, kindStand, "o carrinho do refeitório", 24.2, 0.4, 10.3),
		place(2, "panel-director", kindPanel, "o quadro de luz da diretoria", 4.2, 1.4, 4),
		place(-1, "panel-generator", kindPanel, "o quadro de luz do gerador", 31.8, 1.4, 4),

		place(0, "wristband", kindClue, "a pulseira", 13.3, 0.86, 2.3),
		place(0, "ticket-7", kindClue, "a senha", 7.6, 0.05, 12.6),
		place(1, "prescription", kindClue, "a receita", 4.4, 0.86, 6.7),
		place(1, "chart", kindClue, "o prontuário", 7, 1.01, 13.2),
		place(-1, "tag", kindClue, "a etiqueta", 27.4, 0.05, 9.2),
		place(-1, "xray", kindClue, "a radiografia", 20.2, 0.91, 10.6),
	}),
}

var hospitalCandles = []Object{
	slot(0, 3.2, 1.16, 1.85), slot(0, 13.1, 0.86, 2.5), slot(0, 20, 1.11, 4), slot(0, 19, 0.84, 9.9), slot(0, 22, 0.84, 11.6), slot(0, 21.6, 1.01, 13.4),
	slot(1, 4.4, 0.86, 6.5), slot(1, 12.7, 0.66, 0.45), slot(1, 23.9, 0.66, 0.45), slot(1, 7.3, 1.01, 13.2), slot(1, 24.2, 0.81, 13.1), slot(1, 30.4, 0.05, 7.4),
}

func checkupMystery(d *draw) {
	c := &d.toys.Candles
	c.Want, c.Burn = min(6, d.people+1), 50
	spot := deal(d.r, hospitalCandles)
	for i := range c.Want {
		d.thing(spot(), fmt.Sprintf("vela-%d", i+1), kindCandle, "a vela")
	}
	d.wake()
	d.load(slot(-1, 27.6, 0, 7), "a encomenda do subsolo")
}
