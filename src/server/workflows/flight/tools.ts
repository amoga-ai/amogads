// tools.ts: Flight tools for the AI SDK workflow flight agent (from Vercel's flight-booking-app example). Each tool is a durable "use step".
import { FatalError } from 'workflow'
import { tool } from 'ai'
import { z } from 'zod'

const airports: Record<string, { name: string; city: string; timezone: string }> = {
  SFO: { name: 'San Francisco International Airport', city: 'San Francisco', timezone: 'PST' },
  LAX: { name: 'Los Angeles International Airport', city: 'Los Angeles', timezone: 'PST' },
  JFK: { name: 'John F. Kennedy International Airport', city: 'New York', timezone: 'EST' },
  MIA: { name: 'Miami International Airport', city: 'Miami', timezone: 'EST' },
  ATL: { name: 'Hartsfield-Jackson Atlanta International Airport', city: 'Atlanta', timezone: 'EST' },
  ORD: { name: "O'Hare International Airport", city: 'Chicago', timezone: 'CST' },
}

const airlines = ['United Airlines', 'American Airlines', 'Delta Airlines', 'Southwest Airlines', 'JetBlue']

// Searches for flights (mock): 3 flights at budget, mid and premium prices.
async function searchFlights({ from, to, date }: { from: string; to: string; date: string }) {
  'use step'
  await new Promise((resolve) => setTimeout(resolve, 500))
  const statuses = ['On Time', 'Delayed', 'On Time']
  const priceMultipliers = [1, 1.5, 2.2]
  const basePrice = 150 + Math.floor(Math.random() * 200)
  const flights = [6, 12, 18].map((hour, index) => {
    const departure = new Date(date)
    departure.setHours(hour + Math.floor(Math.random() * 4))
    departure.setMinutes(Math.floor(Math.random() * 60))
    const arrival = new Date(departure.getTime() + (60 + Math.floor(Math.random() * 240)) * 60000)
    const code = ['UA', 'AA', 'DL', 'WN', 'B6'][index % 5]
    return {
      flightNumber: `${code}${Math.floor(Math.random() * 900) + 100}`,
      from: from.toUpperCase().slice(0, 3),
      to: to.toUpperCase().slice(0, 3),
      departure: departure.toISOString(),
      arrival: arrival.toISOString(),
      price: Math.round(basePrice * priceMultipliers[index]),
      airline: airlines[index % airlines.length],
      status: statuses[index],
    }
  })
  return {
    message: `Found ${flights.length} flights from ${from} to ${to} on ${date}`,
    flights: flights.sort((a, b) => a.price - b.price),
  }
}

// Checks a flight's status (mock); fails 10% of the time to show automatic step retries.
async function checkFlightStatus({ flightNumber }: { flightNumber: string }) {
  'use step'
  if (Math.random() < 0.1) throw new Error('Flight status service temporarily unavailable')
  const codes = ['LAX', 'JFK', 'ORD', 'ATL', 'DFW', 'SFO', 'MIA', 'DEN', 'BOS', 'SEA']
  const statuses = ['On Time', 'Delayed', 'Boarding', 'Departed', 'In Flight', 'Landed']
  const from = codes[Math.floor(Math.random() * codes.length)]
  let to = codes[Math.floor(Math.random() * codes.length)]
  while (to === from) to = codes[Math.floor(Math.random() * codes.length)]
  const departure = new Date(Date.now() + (Math.random() - 0.5) * 4 * 60 * 60 * 1000)
  const arrival = new Date(departure.getTime() + (60 + Math.floor(Math.random() * 240)) * 60 * 1000)
  const status = statuses[Math.floor(Math.random() * statuses.length)]
  const delayMinutes = status === 'Delayed' ? Math.floor(Math.random() * 120) + 15 : 0
  const gate = `${['A', 'B', 'C', 'D'][Math.floor(Math.random() * 4)]}${Math.floor(Math.random() * 30) + 1}`
  return {
    flightNumber: flightNumber.toUpperCase(),
    status: status + (delayMinutes ? ` (${delayMinutes} minutes)` : ''),
    departure: departure.toISOString(),
    arrival: arrival.toISOString(),
    actualDeparture: new Date(departure.getTime() + delayMinutes * 60 * 1000).toISOString(),
    actualArrival: new Date(arrival.getTime() + delayMinutes * 60 * 1000).toISOString(),
    from,
    to,
    airline: airlines[Math.floor(Math.random() * airlines.length)],
    gate,
    terminal: Math.floor(Math.random() * 4) + 1,
  }
}

// Returns airport details (mock), or a list of known codes if not found.
async function getAirportInfo({ airportCode }: { airportCode: string }) {
  'use step'
  const airport = airports[airportCode.toUpperCase()]
  if (!airport) {
    return { error: `Airport code ${airportCode} not found`, suggestion: `Try one of these: ${Object.keys(airports).join(', ')}` }
  }
  return {
    code: airportCode.toUpperCase(),
    ...airport,
    terminals: Math.floor(Math.random() * 4) + 1,
    averageDelay: `${Math.floor(Math.random() * 30)} minutes`,
  }
}

// Books a flight (mock). Runs only after the user approves (needsApproval on the tool).
async function bookFlight({ flightNumber, passengerName, seatPreference }: { flightNumber: string; passengerName: string; seatPreference?: string }) {
  'use step'
  await new Promise((resolve) => setTimeout(resolve, 1000))
  if (Math.random() < 0.05) {
    throw new FatalError('Selected seat preference not available. Please try a different preference.')
  }
  const row = Math.floor(Math.random() * 30) + 1
  const seat = seatPreference === 'window' ? 'A' : seatPreference === 'aisle' ? 'C' : 'B'
  return {
    success: true,
    confirmationNumber: `BK${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
    passengerName,
    flightNumber,
    seatNumber: `${row}${seat}`,
    message: 'Flight booked successfully! Check your email for confirmation.',
  }
}

// Returns the baggage allowance for an airline and ticket class (mock).
async function checkBaggageAllowance({ airline, ticketClass }: { airline: string; ticketClass: string }) {
  'use step'
  const allowances = {
    economy: { carryOn: 1, checked: 1, maxWeight: '50 lbs' },
    business: { carryOn: 2, checked: 2, maxWeight: '70 lbs' },
    first: { carryOn: 2, checked: 3, maxWeight: '70 lbs' },
  }
  const allowance = allowances[ticketClass.toLowerCase() as keyof typeof allowances] ?? allowances.economy
  return {
    airline,
    class: ticketClass,
    carryOnBags: allowance.carryOn,
    checkedBags: allowance.checked,
    maxWeightPerBag: allowance.maxWeight,
    oversizeFee: '$150 per bag',
  }
}

// The tools the agent can call. Booking needs the user's approval first.
export const flightTools = {
  searchFlights: tool({
    description: 'Search for available flights between two cities on a specific date',
    inputSchema: z.object({
      from: z.string().describe('Departure city or airport code'),
      to: z.string().describe('Arrival city or airport code'),
      date: z.string().describe('Travel date in YYYY-MM-DD format'),
    }),
    execute: searchFlights,
  }),
  checkFlightStatus: tool({
    description: 'Check the current status of a specific flight',
    inputSchema: z.object({ flightNumber: z.string().describe('Flight number (e.g., UA123)') }),
    execute: checkFlightStatus,
  }),
  getAirportInfo: tool({
    description: 'Get information about a specific airport',
    inputSchema: z.object({ airportCode: z.string().describe('3-letter airport code (e.g., LAX)') }),
    execute: getAirportInfo,
  }),
  bookFlight: tool({
    description: 'Book a flight for a passenger',
    inputSchema: z.object({
      flightNumber: z.string().describe('Flight number to book'),
      passengerName: z.string().describe('Full name of the passenger'),
      seatPreference: z.string().optional().describe('Seat preference: window, aisle, or middle'),
    }),
    needsApproval: true,
    execute: bookFlight,
  }),
  checkBaggageAllowance: tool({
    description: 'Check baggage allowance for a specific airline and ticket class',
    inputSchema: z.object({
      airline: z.string().describe('Name of the airline'),
      ticketClass: z.string().describe('Ticket class: economy, business, or first'),
    }),
    execute: checkBaggageAllowance,
  }),
}

export const FLIGHT_ASSISTANT_PROMPT = `You are a helpful flight booking assistant. You can help users:
- Search for flights between cities
- Check flight status
- Get airport information
- Book flights
- Check baggage allowances

Be friendly and professional. When searching for flights, always ask for travel dates if not provided.
When booking flights, confirm all details before proceeding.`