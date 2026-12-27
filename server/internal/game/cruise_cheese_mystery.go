package game

// What changes in each match of Queijo clandestino: where the clothespin and the cheeses are, which bags are forbidden,
// where the giant cheese stopped and what the inspector asks.

var pegSlots = []Object{
	slot(0, 2.1, 0.86, 0.5), slot(0, 13, 0.86, 1.8), slot(0, 18.3, 0.86, 12.2), slot(0, 4.4, 0.96, 10.7),
	slot(1, 2, 0.86, 2.8), slot(1, 29.6, 0.96, 6.1),
}

const stashCount = 12 // the boxes in cheesePlot

func cheeseMystery(d *draw) {
	d.scent(deal(d.r, pegSlots)(), stashCount)
	d.xray()
	d.crane()
}
