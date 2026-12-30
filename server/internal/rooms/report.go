package rooms

import (
	"context"
	"slices"
	"strconv"

	"desconfia/server/internal/game"
)

// Somebody can report another person of the room. The game has no accounts and records nothing, so what is left is the room, the reason and the number of the person.

// reasons are the ones in web/src/group.ts. Free text could bring personal data to the log.
var reasons = []string{"insult", "harassment", "hate", "nickname", "other"}

// Reported tells whoever complained that it reached the log.
type Reported struct{ Who int }

// Report writes down that somebody complained about a person. It returns false when the room has closed.
func (s *Seat) Report(ctx context.Context, who int, reason string) bool {
	return s.room.post(ctx, func(t *table) { t.report(s, who, reason) })
}

func (t *table) report(s *Seat, who int, reason string) {
	from, ok := t.seats[s]
	known := slices.ContainsFunc(t.game.State().Players, func(p game.PlayerState) bool { return p.ID == who })
	if !ok || !known || who == from || !slices.Contains(reasons, reason) {
		return
	}
	if about := [2]int{from, who}; !t.reports[about] {
		if t.reports == nil {
			t.reports = map[[2]int]bool{}
		}
		t.reports[about] = true
		player := strconv.Itoa(who)
		t.log.Error("a player was reported", "error", "player "+player+": "+reason, "player", player, "reason", reason, "incident", true)
	}
	t.deliver(s, Reported{who})
}
