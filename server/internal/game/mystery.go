package game

import "fmt"

// Mystery holds the drawn answers. Nothing here goes to the browser before somebody finds it.
type Mystery struct {
	pages   map[string]page   // what is written on each object that can be read
	code    string            // of the safe
	hands   int               // the right time, in minutes from 12:00
	symbols []int             // the chest's, in order
	guests  []string          // who came to dinner
	seats   []int             // the guest of each chair, from the door to the piano
	keys    []int             // the sound of each piano key
	recipe  []string          // the ingredients of the soup, in order
	answers map[string]string // the answer of each puzzle, only told at the end
}

type page struct {
	Title string
	Text  string
	helps string // the puzzle it helps to solve
	clue  bool   // counts as a clue found
}

// clues is how many clues to a puzzle there are in the house.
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

// spokenTime writes the time out in full, the way people say it.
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
