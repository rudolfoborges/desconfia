package game

import "fmt"

// Mystery guarda as respostas sorteadas. Nada daqui vai para o navegador sem alguém ter achado.
type Mystery struct {
	pages   map[string]page   // o que está escrito em cada objeto que dá para ler
	code    string            // do cofre
	hands   int               // hora certa, em minutos a partir das 12:00
	symbols []int             // os da arca, na ordem
	guests  []string          // quem veio jantar
	seats   []int             // o convidado de cada cadeira, da porta para o piano
	keys    []int             // o som de cada tecla do piano
	recipe  []string          // os ingredientes da sopa, na ordem
	answers map[string]string // a resposta de cada enigma, contada só no fim
}

type page struct {
	Title string
	Text  string
	helps string // o enigma que ela ajuda a resolver
	clue  bool   // conta como pista achada
}

// clues diz quantas pistas um enigma tem na casa.
func (m Mystery) clues(puzzle string) int {
	n := 0
	for _, p := range m.pages {
		if p.clue && p.helps == puzzle {
			n++
		}
	}
	return n
}

var hourNames = []string{"doze", "uma", "duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze"}
var minuteNames = map[int]string{5: "cinco", 10: "dez", 15: "quinze", 20: "vinte", 25: "vinte e cinco"}

// spokenTime escreve a hora por extenso, do jeito que se fala.
func spokenTime(hands int) string {
	h, m := hands/60, hands%60
	verb := "eram"
	if h == 1 {
		verb = "era"
	}
	switch {
	case m == 0:
		return fmt.Sprintf("%s %s em ponto", verb, hourNames[h])
	case m == 30:
		return fmt.Sprintf("%s %s e meia", verb, hourNames[h])
	case m < 30:
		return fmt.Sprintf("%s %s e %s", verb, hourNames[h], minuteNames[m])
	}
	next := (h + 1) % 12
	article := "as"
	if next == 1 {
		article = "a"
	}
	return fmt.Sprintf("faltavam %s para %s %s", minuteNames[60-m], article, hourNames[next])
}
