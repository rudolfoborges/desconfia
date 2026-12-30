package transport

import (
	"encoding/json"
	"strings"
	"testing"

	"desconfia/server/internal/game"
	"desconfia/server/internal/rooms"
)

// If one of these changes, web/src/types.ts has to change with it.
func TestMessageFormat(t *testing.T) {
	for want, msg := range map[string]any{
		`{"t":"fix","f":-1,"x":1.5,"z":2}`:                                                                                game.Fix{At: game.Vec{X: 1.5, Z: 2, F: -1}},
		`{"t":"read","title":"Capa","text":"Página"}`:                                                                     game.Read{Title: "Capa", Text: "Página"},
		`{"t":"read","title":"Capa","text":"Página","lie":"Outra"}`:                                                       game.Read{Title: "Capa", Text: "Página", Lie: "Outra"},
		`{"t":"role","saboteur":true}`:                                                                                    game.Role{Saboteur: true},
		`{"t":"tally","who":2,"votes":[{"from":1,"to":2}]}`:                                                               game.Tally{Who: 2, Votes: []game.Accusation{{From: 1, To: 2}}},
		`{"t":"role","saboteur":false,"over":true}`:                                                                       game.Role{Over: true},
		`{"t":"tally","who":2,"votes":null,"caught":true,"clues":["note"],"line":"impostor-right-1"}`:                     game.Tally{Who: 2, Caught: true, Clues: []string{"note"}, Line: "impostor-right-1"},
		`{"t":"task","prank":"duck","f":1,"x":1,"y":2,"z":3,"left":60.5,"held":1.5,"busy":true,"still":false,"rights":1}`: game.Task{Prank: "duck", F: 1, X: 1, Y: 2, Z: 3, Left: 60.5, Held: 1.5, Busy: true, Rights: 1},
		`{"t":"open","k":"safe"}`:                                                                                         game.Open{Kind: "safe"},
		`{"t":"open","k":"chest","size":5}`:                                                                               game.Open{Kind: "chest", Size: 5},
		`{"t":"wires","step":2,"total":6,"alone":false,"yours":true,"key":-1}`:                                            game.Wires{Step: 2, Total: 6, Yours: true, Key: -1},
		`{"t":"progress","puzzles":[{"id":"safe","done":false,"open":true,"found":2,"total":4}],"doors":[]}`:              game.Progress{Puzzles: []game.PuzzleState{{ID: "safe", Open: true, Found: 2, Total: 4}}, Doors: []string{}},
		`{"t":"notebook","clues":[{"id":"plant","out":true,"owner":2,"open":false,"text":"","lie":"é o papagaio"}],"voting":true,"letter":false,"voted":[2],"tied":["where"],"mine":[1,0,5],"memos":[{"id":"find-3","kind":"book","title":"Um livro","text":"Era uma vez."}]}`: game.Notebook{
			Clues: []game.ClueState{{ID: "plant", Out: true, Owner: 2, Lie: "é o papagaio"}}, Voting: true, Voted: []int{2}, Tied: []string{"where"}, Mine: []int{1, 0, 5},
			Memos: []game.Memo{{ID: "find-3", Kind: "book", Title: "Um livro", Text: "Era uma vez."}}},
		`{"t":"note","id":"busy","who":"Ana"}`:                           game.Note{ID: "busy", Who: "Ana"},
		`{"t":"note","id":"wardrobe-empty"}`:                             game.Note{ID: "wardrobe-empty"},
		`{"t":"ev","k":"dark"}`:                                          game.Event{Kind: "dark"},
		`{"t":"ev","k":"point","who":2,"text":"vaso","f":1,"x":1,"y":2}`: game.Event{Kind: "point", Who: 2, Text: "vaso", F: 1, X: 1, Y: 2},
		`{"t":"start","round":2,"scenario":"mansion","house":{"floors":[],"stairs":[],"boxes":[],"objects":[]},"plot":{"id":"dinner","name":"O jantar","light":"","letter":"cauldron","puzzles":[{"id":"table","label":"Mesa","goal":"Arrumem.","clues":"fofocas","needs":["soup"]}],"questions":[{"id":"who","label":"Quem","options":["o bispo"]}],"clues":[{"id":"card","label":"Cartão","puzzle":"table","question":"who"}],"objects":[{"id":"piano","kind":"piano","label":"o piano","f":0,"x":1,"y":2,"z":3}]},"finds":[]}`: game.Start{Round: 2, Scenario: "mansion", House: game.House{Floors: []game.Floor{}, Stairs: []game.Stair{}, Boxes: []game.Box{}, Objects: []game.Object{}}, Finds: []game.Object{}, Plot: game.Plot{
			ID: "dinner", Name: "O jantar", Letter: "cauldron",
			Puzzles:   []game.Puzzle{{ID: "table", Label: "Mesa", Goal: "Arrumem.", Clues: "fofocas", Needs: []string{"soup"}}},
			Questions: []game.Question{{ID: "who", Label: "Quem", Options: []string{"o bispo"}}},
			Clues:     []game.Clue{{ID: "card", Label: "Cartão", Puzzle: "table", Question: "who"}},
			Objects:   []game.Object{{ID: "piano", Kind: "piano", Label: "o piano", X: 1, Y: 2, Z: 3}}}},
		`{"t":"open","k":"seating","size":2,"names":["o bispo","a sogra"]}`:                                    game.Open{Kind: "seating", Size: 2, Names: []string{"o bispo", "a sogra"}},
		`{"t":"tune","notes":["cow","duck"]}`:                                                                  game.Tune{Notes: []string{"cow", "duck"}},
		`{"t":"progress","puzzles":[],"doors":[],"pot":["duck"],"strewn":[{"id":"crown","f":-1,"x":1,"z":2}]}`: game.Progress{Puzzles: []game.PuzzleState{}, Doors: []string{}, Pot: []string{"duck"}, Strewn: []game.Strewn{{ID: "crown", F: -1, X: 1, Z: 2}}},
		`{"t":"moved"}`:            rooms.Moved{},
		`{"t":"reported","who":2}`: rooms.Reported{Who: 2},
		`{"t":"smell","level":-1}`: game.Smell{Level: -1},
		`{"t":"spin","turn":3}`:    game.Spin{Turn: 3},
		`{"t":"torn","title":"Pedaço","text":"Bordas","left":-1,"right":4}`: game.Torn{Title: "Pedaço", Text: "Bordas", Left: -1, Right: 4},
		`{"t":"lookout","rocks":[[-31,5.5,3.6]],"sail":2.7,"side":-1.2}`:    game.Lookout{Rocks: []game.Rock{{X: -31, Z: 5.5, R: 3.6}}, Sail: 2.7, Side: -1.2},
		`{"t":"lookout","rocks":[],"sail":2.7,"side":0}`:                    game.Lookout{Sail: 2.7},
		`{"t":"end","won":true,"left":9,"solved":4,"total":4,"answer":"era","crime":[{"label":"Quem","truth":"o general","said":""}],"ranking":[{"id":1,"name":"Ana","character":"chef","score":100,"title":"X","kept":[{"id":"right","points":50}],"crown":true,"crowns":2},{"id":2,"name":"Bia","character":"actress","score":0,"title":"Y","kept":[]}],"saboteur":1,"king":true}`: game.End{Won: true, Left: 9, Solved: 4, Total: 4, Answer: "era", Crime: []game.Verdict{{Label: "Quem", Truth: "o general"}}, Ranking: []game.Rank{{ID: 1, Name: "Ana", Character: "chef", Score: 100, Title: "X", Kept: []game.Kept{{ID: "right", Points: 50}}, Crown: true, Crowns: 2}, {ID: 2, Name: "Bia", Character: "actress", Title: "Y"}}, Saboteur: 1, King: true},
		`{"t":"sheet","left":2}`: game.Linen{Left: 2},
		`{"t":"ticket","n":23}`:  game.Ticket{Number: 23},
		`{"t":"paint","f":1,"pieces":[[1,2,3,4,5,6,7,8,9,10,11,12.5]]}`:                         game.Paint{F: 1, Pieces: [][12]float64{{1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12.5}}},
		`{"t":"paint","f":1,"pieces":[]}`:                                                       game.Paint{F: 1, Pieces: [][12]float64{}},
		`{"t":"venues","pick":"","impostor":true,"list":[{"id":"hotel","played":1,"total":4}]}`: game.Venues{Impostor: true, List: []game.Venue{{ID: "hotel", Played: 1, Total: 4}}},
		`{"t":"s","phase":"playing","left":1,"total":2,"paused":false,"dark":true,"coming":3,"hides":["sofa"],"lever":0,"hands":0,"disc":4,"host":1,"players":[{"id":1,"name":"Ana","character":"chef","chose":true,"on":true,"f":1,"x":1,"z":2,"yaw":3,"run":true,"fall":false,"hide":"sofa","closet":"","peel":true,"soup":"thin","bell":true,"item":"duck","tray":true,"sway":0.5,"score":-30,"crown":true,"sheet":true,"reading":true,"shape":"flat","build":"+0-","gown":true}],"peels":[{"who":1,"f":0,"x":3,"z":4}],"killer":{"f":2,"x":1,"z":2,"yaw":3,"fall":false,"blind":true,"sniff":true,"crown":true},"meeting":{"left":9,"voted":[1]}}`: game.State{
			Phase: game.Playing, Left: 1, Total: 2, Dark: true, Coming: 3, Disc: 4, Host: 1, Hides: []string{"sofa"},
			Players: []game.PlayerState{{ID: 1, Name: "Ana", Character: "chef", Chose: true, On: true, F: 1, X: 1, Z: 2, Yaw: 3, Run: true, Hide: "sofa", Peel: true, Soup: "thin", Bell: true, Item: "duck", Tray: true, Sway: 0.5, Score: -30, Crown: true, Sheet: true, Reading: true, Shape: "flat", Build: "+0-", Gown: true}},
			Peels:   []game.PeelState{{Who: 1, X: 3, Z: 4}},
			Killer:  &game.KillerState{F: 2, X: 1, Z: 2, Yaw: 3, Blind: true, Sniff: true, Crown: true},
			Meeting: &game.MeetingState{Left: 9, Voted: []int{1}},
		},
	} {
		got, err := encode(msg)
		if err != nil || string(got) != want {
			t.Errorf("%T\n got  %s\n want %s (%v)", msg, got, want, err)
		}
	}
	if _, err := encode(struct{}{}); err == nil {
		t.Error("an unknown message should be an error")
	}
}

func TestActionFormat(t *testing.T) {
	a, err := decode([]byte(`{"t":"move","x":1,"z":2,"yaw":3,"run":true,"fall":true}`))
	if want := (game.Action{Kind: "move", X: 1, Z: 2, Yaw: 3, Run: true, Fall: true}); err != nil || a != want {
		t.Errorf("got %+v (%v)", a, err)
	}
	var hi hello
	if err := json.Unmarshal([]byte(`{"t":"hello","name":"Ana","token":"x","plays":{"crime":2}}`), &hi); err != nil || hi.Plays["crime"] != 2 {
		t.Errorf("the greeting lost the plots: %+v (%v)", hi, err)
	}
	if _, err := decode([]byte(strings.Repeat("x", 9))); err == nil {
		t.Error("accepted a request that is not JSON")
	}
}
