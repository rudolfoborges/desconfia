package game

import "slices"

// The mansion: the killer's routes and the start of a match. The plan is in mansion_house.go.
// Each plot has its own files: mansion_crime*.go, mansion_dinner*.go, mansion_will*.go and mansion_seance*.go.

var mansion = Scenario{
	ID:     "mansion",
	Name:   "A mansão",
	Plots:  []Plot{crimePlot, dinnerPlot, willPlot, seancePlot},
	house:  mansionHouse(),
	spawns: on(0, 6, 7.6, 7.4, 7.2, 4.6, 7.2, 6.8, 6.2, 5.2, 8.8, 3.4, 7.8),
	routes: mansionRoutes,
	closetFronts: map[string]Vec{
		"wardrobe-1": {10.4, 6.95, 0}, "wardrobe-2": {13.6, 7.95, 0}, "wardrobe-3": {12, 11.4, 0},
		"wardrobe-4": {1.6, 15.95, 0}, "wardrobe-5": {22.4, 17.55, 0},
		"wardrobe-6": {6.4, 5.95, 1}, "wardrobe-7": {14.6, 6.15, 1},
	},
	bells: slices.Concat(strayBookSlots, countessSlots, generalSlots),
	pranks: []Object{
		prank("moustache", 0, 3, 1.95, 0.3), prank("whoopee", 0, 21.35, 0.6, 3.65), prank("chicken", 0, 14.85, 1, 15.55),
		prank("duck", 1, 12.1, 0.6, 6.8), prank("underpants", 1, 13.75, 1.6, 11.65),
	},
	circle: Circle{Vec{6.2, 7.5, 0}, 1.6},
}

// on makes a list of points on a level from x, z pairs.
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
	{ID: "corridor", Path: on(0, 0.8, 11.4, 6, 11.4, 6, 8.8, 2.4, 7.2, 2.4, 2.4, 6.6, 2.7, 8, 5, 12, 5,
		14, 5, 14, 1.9, 19.2, 1.9, 19.2, 5, 18, 8.6, 18, 11.4, 23.2, 11.4)},
	{ID: "fireplace", Path: on(0, 1.1, 6, 2.4, 7.2, 6, 8.8, 6, 11.4, 4, 11.4, 4, 14.3, 2.2, 14.3, 2.2, 18.2,
		8, 18.2, 9.4, 16.4, 12.6, 16.4, 13.6, 17.4, 18.2, 17.4, 18.6, 14.8, 23.2, 15.6)},
	{ID: "stairs", Path: join(
		on(1, 0.9, 2.9, 6.4, 2.9, 12.6, 2.9, 12.6, 1),
		on(0, 6.7, 1, 6.6, 2.7, 8, 5, 6, 8.8, 6, 11.4, 15, 11.4, 15, 14.6, 18.6, 14.8, 23.2, 15.6))},
	{ID: "kitchen", Path: join(
		on(0, 23.2, 15.6, 18.6, 14.8, 15, 14.6, 15, 11.4, 6, 11.4, 6, 8.8, 8, 5, 6.6, 2.7, 6.7, 1),
		on(1, 12.6, 1, 12.6, 2.9, 10.5, 2.9, 10.5, 8.3, 10.5, 2.9, 3.8, 2.9, 3.8, 6.5, 4.4, 10.6, 3.8, 6.5, 3.8, 2.9, 0.9, 2.9))},
	{ID: "window", Path: on(1, 22.6, 11.6, 20, 10.8, 20.2, 7, 16.8, 6.5, 16.8, 2.9, 10.5, 2.9, 10.5, 8.3, 10.5, 2.9,
		3.8, 2.9, 3.8, 6.5, 4.4, 10.6, 3.8, 6.5, 3.8, 2.9, 0.9, 2.9)},
	{ID: "cellar", Needs: "door-cellar", Path: join(
		on(-1, 22.7, 9, 22.2, 11, 18.4, 11.2, 15.2, 11.4, 15.2, 17, 10, 17, 10, 9.4, 16, 9.4, 19.4, 13.6, 20, 16.2, 22.6, 16.6, 22.6, 19),
		on(0, 16.2, 19, 15.6, 17.5, 18.3, 17.4, 18.6, 14.8, 15, 14.6, 15, 11.4, 0.8, 11.4))},
	{ID: "attic", Needs: "door-attic", Path: join(
		on(2, 9.2, 8.6, 9.6, 4, 13.2, 3.2, 17.6, 3.2, 18, 5.9, 22.8, 5.2, 22.8, 1),
		on(1, 16.6, 1, 16.8, 2.9, 16.8, 6.5, 15.4, 8.7, 16, 10.8, 20, 10.8, 20.2, 7, 16.8, 6.5, 16.8, 2.9, 12.6, 2.9, 12.6, 1),
		on(0, 6.7, 1, 6.6, 2.7, 8, 5, 6, 8.8, 6, 11.4, 0.8, 11.4))},
}
