package game

import "slices"

// Characters are the ones people can play. Their looks, colour and manner are in web/src/characters.ts, under the same id.
// There has to be one for each seat, because nobody repeats.
var Characters = []string{"tourist", "actress", "detective", "chef", "magician", "strongman"}

func (g *Game) characterTaken(id string) bool {
	return slices.ContainsFunc(g.players, func(p *player) bool { return p.character == id })
}

func (g *Game) drawCharacter() string {
	free := slices.DeleteFunc(slices.Clone(Characters), g.characterTaken)
	return free[g.rng.IntN(len(free))]
}

// pickCharacter changes the character outside a match. Whoever chose it first keeps it;
// whoever only got it in the draw swaps with the one who asked, or nobody could choose in a full room.
func (g *Game) pickCharacter(p *player, id string) {
	if g.phase == Playing || !slices.Contains(Characters, id) {
		return
	}
	for _, other := range g.players {
		if other == p || other.character != id {
			continue
		}
		if other.chose {
			return
		}
		other.character = p.character
	}
	p.character, p.chose = id, true
}
