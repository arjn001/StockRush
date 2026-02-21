
// What to I envision this panel to be 
// 1.
// Welcome to StockRush (logo from docs img folder (stockrush_logo.png))
// 2.
// Info panel:

// Learn how to invest
// Challenge friends and earn rewards
// Make your own dashboard!


function LandingInfo() {
    return (
        <div>
            <div className="mb-6">
                <h2 className="text-3xl font-bold">
                    Stock<span className="text-green-500">Rush</span>
                </h2>
            </div>

            <ul className="space-y-3 text-gray-300">
                <li>Learn how to invest</li>
                <li>Challenge friends and earn rewards</li>
                <li>Make your own dashboard!</li>
            </ul>
        </div>
    )
}
export default LandingInfo