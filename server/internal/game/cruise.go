package game

// The cruise: the killer's ways in and the start of the match. The plan is in cruise_house.go and the waves are in wave.go.

var cruise = Scenario{
	ID:     "cruise",
	Name:   "O cruzeiro",
	Plots:  []Plot{overboardPlot, karaokePlot, cheesePlot, islandPlot},
	house:  cruiseHouse(),
	spawns: on(0, 13.2, 4, 14.6, 3.2, 16, 4, 13.4, 5.4, 14.8, 5.2, 16.2, 5.4),
	routes: cruiseRoutes,
	closetFronts: map[string]Vec{
		"closet-dressing": {1.6, 3.15, 0}, "closet-reception": {22.1, 0.95, 0}, "closet-kitchen": {1.6, 8.85, 0}, "closet-infirmary": {28.4, 9.75, 0},
		"closet-1": cabinFront(1), "closet-4": cabinFront(4), "closet-6": cabinFront(6), "closet-7": cabinFront(7),
	},
	bells: []Object{
		slot(0, 23.2, 1.1, 5.55), slot(0, 12.5, 0.8, 1.6), slot(0, 13.2, 0.9, 10.8), slot(0, 5, 0.9, 10.7), slot(0, 18.6, 0.8, 12.1),
		slot(1, 1.5, 0.8, 2.8), slot(1, 29.6, 0.9, 5.8), slot(2, 21, 1.15, 5),
	},
	pranks: []Object{
		prank("teeth", 0, 12.35, 1, 2.25), prank("wig", 0, 9.5, 1.4, 1.2), prank("fish", 0, 25.6, 1.2, 5.15),
		prank("captain-duck", 1, 1.35, 0.9, 3.45), prank("flag", 2, 29.3, 1.6, 6),
	},
	circle: Circle{Vec{14.6, 4.2, 0}, 1.6},
	sails:  true,

	retired: []Plot{rehearsalPlot},
}

// cabinFront is where someone stands after leaving the closet of a cabin.
func cabinFront(n int) Vec {
	x, z := cabinSpot(n, 1.6, 1.65)
	return Vec{x, z, 1}
}

// cabinsLoop looks into some cabins and goes back to the corridor.
func cabinsLoop(numbers ...int) []Vec {
	var out []Vec
	for _, n := range numbers {
		_, middle := cabinAt(n)
		_, z := cabinSpot(n, 0, 2.9)
		out = append(out, Vec{middle, 6, 1}, Vec{middle, z, 1}, Vec{middle, 6, 1})
	}
	return out
}

var cruiseRoutes = []Route{
	{ID: "gangway", Path: on(0, 29.4, 4, 22.2, 4, 18.4, 4.2, 11.4, 5.3, 5, 5.3, 3, 5.5, 3, 9.1, 7.4, 9.6, 10.6, 10.2, 11.6, 9, 18.4, 9.1, 22, 9.1, 28.3, 9, 28.3, 4, 29.4, 4)},
	{ID: "trapdoor", Path: on(0, 7.8, 2.6, 10.4, 3.6, 11.5, 5.3, 11.5, 9, 10.6, 10.2, 7.4, 9.6, 3, 9.1, 3, 5.5, 5, 5.3, 11.4, 5.3, 18.4, 4.2, 22.2, 4, 28.3, 4, 28.3, 9, 22, 9.1, 18.4, 9.1)},
	{ID: "dumbwaiter", Path: join(
		on(0, 7.7, 11.9, 7.6, 10.2, 10.6, 10.2, 11.6, 9, 18.4, 9.1, 22, 9.1, 28.3, 9, 28.3, 4, 22.9, 3.6, 22.9, 1),
		on(1, 29, 1, 29, 4.7, 23.2, 6), cabinsLoop(4, 7), on(1, 7, 6))},
	{ID: "funnel", Path: join(
		on(2, 27, 5.8, 26.8, 3, 18, 2.8, 9, 2.4, 9, 6, 9, 10.9, 16.4, 10.9, 16.6, 8.5, 22.8, 8.4, 29, 8.6, 29, 11),
		on(1, 22.9, 11, 22.9, 8.4, 23.2, 6), cabinsLoop(8, 2), on(1, 3.4, 6))},
	{ID: "raft", Path: on(2, 16.4, 11.2, 9, 10.9, 1, 10.4, 1, 1.6, 8.8, 1.6, 9, 2.4, 18, 2.8, 22.8, 3.6, 22.8, 8.4, 29, 8.6, 29, 4)},
	{ID: "porthole", Path: join(
		on(1, 3.4, 8, 3.4, 6), cabinsLoop(5, 3), on(1, 23.2, 6, 29, 4.7, 29, 1),
		on(0, 22.9, 1, 22.9, 3.6, 18.4, 4.2, 18.4, 9.1, 11.6, 9, 10.6, 10.2, 7.4, 9.6, 3, 9.1))},
	{ID: "engine", Needs: "door-engine", Path: join(
		on(-1, 4.8, 2, 14.6, 2.4, 14.8, 10.4, 17, 10.5, 19.6, 9, 21.3, 8.6, 21.3, 4, 22.3, 6.4, 24.4, 6.4, 28.8, 6.6, 29, 12),
		on(0, 22.4, 12, 22, 9.1, 18.4, 9.1, 11.6, 9, 11.5, 5.3, 18.4, 4.2, 22.2, 4, 29.4, 4))},
}
