package game

// The hotel in the snow: the killer's routes and the start of a match. The plan is in hotel_house.go.
// Each plot has its own files: hotel_checkout*.go, hotel_yeti*.go, hotel_wedding*.go and hotel_inspector*.go.

var hotel = Scenario{
	ID:     "hotel",
	Name:   "O hotel na neve",
	Plots:  []Plot{checkoutPlot, yetiPlot, weddingPlot, inspectorPlot},
	house:  hotelHouse(),
	spawns: on(0, 11, 7.2, 12.4, 6.8, 11.2, 4.8, 12.6, 4.4, 9.9, 3.8, 9.8, 6.9),
	routes: hotelRoutes,
	closetFronts: map[string]Vec{
		"wardrobe-1": {18.4, 2.95, 0}, "wardrobe-2": {21.6, 7.25, 0}, "wardrobe-3": {11.4, 14.75, 0}, "wardrobe-4": {17, 15.25, 0},
		"wardrobe-5": {1.6, 5.65, 1}, "wardrobe-6": {14.6, 5.65, 1}, "wardrobe-7": {5.9, 5.65, 2}, "wardrobe-8": {18.9, 5.65, 2},
	},
	bells: []Object{
		slot(0, 5.2, 1.1, 2.9), slot(0, 14, 0.8, 5.8), slot(0, 4.4, 0.8, 11.7), slot(0, 9.2, 0.9, 9),
		slot(1, 0.4, 0.8, 8.2), slot(1, 17.7, 0.8, 8.2), slot(2, 9.07, 0.8, 8.2), slot(2, 22.07, 0.8, 8.2),
	},
	pranks: []Object{
		prank("long-johns", 0, 8.4, 1.4, 0.85), prank("glasses", 0, 9.6, 1.9, 15.7), prank("snowman", 0, 24.25, 0.6, 7.75),
		prank("penguin", 0, 24.3, 1.1, 9.55), prank("nose", 1, 20.4, 1.95, 0.3),
	},
	circle: Circle{Vec{11.3, 6.1, 0}, 1.6},
	lift:   &hotelShaft,
}

// roomsLoop goes into some bedrooms of a floor and back to the corridor.
func roomsLoop(f int, rooms ...int) []Vec {
	var out []Vec
	for _, n := range rooms {
		_, middle := hotelRoom(n)
		out = append(out, Vec{middle, 3, f}, Vec{middle, 6.6, f}, Vec{middle, 3, f})
	}
	return out
}

var hotelRoutes = []Route{
	{ID: "door", Path: on(0, 0.9, 6.6, 6, 7, 6, 10, 2, 10.2, 2, 14.2, 10, 14.2, 10.6, 12.3, 15.8, 12.3, 20.4, 12.3, 22.8, 11.4, 22.8, 6.4,
		21.4, 4.9, 18.4, 4.9, 16.4, 3.6, 9.4, 3.8, 0.9, 4.2)},
	{ID: "elevator", Path: on(0, 11.2, 3.2, 16.6, 3.6, 16.6, 10.4, 16, 12.3, 10.6, 12.3, 10, 14.2, 2, 14.2, 2, 10.2, 6, 10, 6, 7, 0.9, 6.6)},
	{ID: "kitchen", Path: join(
		on(0, 25.2, 12.6, 20.4, 12.3, 10.6, 12.3, 10, 14.2, 2, 14.2, 2, 10.2, 6, 10, 6, 7, 10, 7, 12.9, 3.6, 13.2, 1),
		on(1, 19.2, 1, 19.2, 3), roomsLoop(1, 5, 4), on(1, 1, 3))},
	{ID: "ski", Path: on(0, 25.2, 6.4, 22.8, 6.4, 21.4, 4.9, 18.4, 4.9, 16.6, 7.4, 16.6, 10.4, 16, 12.3, 22.8, 12.3, 22.8, 6.4, 21.4, 4.9,
		18.4, 4.9, 16.4, 6.9, 12, 7.4, 6, 7, 0.9, 6.6)},
	{ID: "window", Path: join(on(2, 25.2, 3), roomsLoop(2, 6, 4, 2), on(2, 3.2, 3, 3.2, 1), on(1, 9.1, 1, 9.1, 3), roomsLoop(1, 3, 6), on(1, 25.2, 3))},
	{ID: "bedrooms", Path: join(on(1, 0.9, 3), roomsLoop(1, 1, 3, 6), on(1, 19.2, 3, 19.2, 1),
		on(0, 13.2, 1, 13.2, 3.6, 9.6, 3.8, 9.6, 7, 6, 7, 6, 10, 2, 10.2, 2, 14.2, 10, 14.2, 10.6, 12.3, 16, 12.3, 16.6, 10.4, 16.6, 7.2, 0.9, 6.6))},
	{ID: "service", Needs: "door-service", Path: join(
		on(-1, 24.8, 2.4, 21.6, 4.6, 9, 4.4, 8.9, 7.4, 8.9, 12.4, 11.6, 13, 18, 13, 25.2, 13.1, 25.2, 15),
		on(0, 19.4, 15, 19.4, 12.4, 22.8, 11.4, 22.8, 6.4, 21.4, 4.9, 18.4, 4.9, 16.4, 6.9, 12, 7.4, 6, 7, 0.9, 6.6))},
}
