// Retired public endpoint. The existing records and authenticated settings routes remain available.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  return res.status(410).json({ error: 'The Identity Ceiling Assessment is inactive.' });
}
