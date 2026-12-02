process.env['NODE_ENV'] = 'test'
process.env['MONGODB_URI'] = 'mongodb://localhost:27017/mega-portfolio-test'
process.env['JWT_SECRET'] = 'test-secret-must-be-at-least-32-chars-long'
// MFA_ENCRYPTION_KEY must be exactly 64 lowercase hex chars (32 bytes)
process.env['MFA_ENCRYPTION_KEY'] = '00000000000000000000000000000000000000000000000000000000000000ff'
