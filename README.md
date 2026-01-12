# Identity Verification System

A secure, robust identity verification system that compares user-submitted data with official national ID records. Designed with strict security rules and flexible name matching. Built with JavaScript for browser and Node.js environments.

## Features

- ✅ **Exact CIN Matching**: National ID numbers must match exactly (no flexibility)
- ✅ **Exact DOB Matching**: Birth dates must match exactly in YYYY-MM-DD format
- ✅ **Intelligent Name Matching**: Allows minor spelling differences (85% similarity threshold)
- ✅ **Input Validation**: Comprehensive checks for missing or malformed data
- ✅ **JSON Output**: Clean, consistent JSON response format
- ✅ **Detailed Reporting**: Includes confidence levels and detailed checks
- ✅ **Browser & Node.js**: Works in both browser and server environments
- ✅ **REST API**: Full HTTP server with API endpoints

## Files

### Core
- `verification.js` - Core verification module (IdentityVerifier class) - Works in browser & Node.js
- `index.html` - Complete HTML form interface with real-time verification
- `server.js` - Node.js HTTP server with REST API endpoints
- `test.js` - Comprehensive test cases for Node.js

## Quick Start

### Option 1: HTML Form (Browser)
Simply open `index.html` in a web browser to use the interactive form interface.

### Option 2: Node.js Server
```bash
node server.js
```
Then open http://localhost:3000 in your browser.

### Option 3: Node.js Tests
```bash
node test.js
```

## Installation

No external dependencies required! The system uses only JavaScript standard library and built-in Node.js modules.

Requirements:
- **Browser**: Any modern browser (Chrome, Firefox, Safari, Edge)
- **Node.js**: Version 10+ (optional, for server/testing)

## Usage

### Method 1: HTML Form (Browser)
Open `index.html` in your browser. Fill in the form fields and click "Verify Identity". Results display immediately with detailed checks.

### Method 2: Node.js Direct
```bash
node -e "
const { IdentityVerifier } = require('./verification.js');
const verifier = new IdentityVerifier();
const result = verifier.verify(
  {full_name: 'Ahmed Mohammed', cin: 'AB123456789', date_of_birth: '1990-05-15'},
  {full_name: 'Ahmed Mohammed', cin: 'AB123456789', date_of_birth: '1990-05-15'}
);
console.log(JSON.stringify(result, null, 2));
"
```

### Method 3: REST API
```bash
# Start the server
node server.js

# In another terminal, call the API
curl -X POST http://localhost:3000/api/verify \
  -H "Content-Type: application/json" \
  -d '{
    "userData": {
      "full_name": "Ahmed Mohammed",
      "cin": "AB123456789",
      "date_of_birth": "1990-05-15"
    },
    "nationalIDData": {
      "full_name": "Ahmed Mohammed",
      "cin": "AB123456789",
      "date_of_birth": "1990-05-15"
    }
  }'
```

### Method 4: Browser Script
```html
<script src="verification.js"></script>
<script>
  const verifier = new IdentityVerifier();
  const result = verifier.verify(userData, nationalIDData);
  console.log(result);
</script>
```

## Response Format

All verification results are returned in this JSON format:

```json
{
  "status": "valid" | "invalid",
  "confidence": "high" | "medium" | "low",
  "reason": "short technical explanation",
  "next_action": "approve_account" | "reject_account",
  "detailed_checks": {
    "name": {"valid": true/false, "message": "explanation"},
    "cin": {"valid": true/false, "message": "explanation"},
    "dob": {"valid": true/false, "message": "explanation"}
  }
}
```

## Response Status Explanation

| Status | Confidence | Meaning |
|--------|-----------|---------|
| `valid` | `high` | All checks passed - approve account |
| `invalid` | `high` | CIN or DOB mismatch detected - reject account |
| `invalid` | `medium` | 2/3 checks passed but critical data missing - review needed |
| `invalid` | `high` | Input validation failed - malformed or missing data |

## Verification Rules

### Name Matching
- **Allowed**: Minor spelling differences, case differences, extra spaces
- **Similarity Threshold**: 85% match required
- **Examples**:
  - ✅ "Ahmed" vs "Ahmed" (exact match)
  - ✅ "Ahmed Mohammed" vs "Ahmed Mohamad" (minor spelling)
  - ✅ "AHMED MOHAMMED" vs "Ahmed Mohammed" (case difference)
  - ❌ "John Smith" vs "Ahmed Mohammed" (major difference)

### CIN (National ID Number)
- **Requirement**: Must match EXACTLY
- **No Flexibility**: Even a single character difference will cause rejection
- **Examples**:
  - ✅ "AB123456789" vs "AB123456789" (exact)
  - ❌ "AB123456789" vs "AB123456788" (one digit different)

### Date of Birth
- **Requirement**: Must match EXACTLY
- **Format**: YYYY-MM-DD (ISO 8601)
- **No Flexibility**: Even a single day difference will cause rejection
- **Examples**:
  - ✅ "1990-05-15" vs "1990-05-15" (exact)
  - ❌ "1990-05-15" vs "1990-05-16" (one day different)
  - ❌ "15/05/1990" vs "1990-05-15" (format mismatch)

## Required Fields

Both `user_data` and `national_id_data` must contain these fields:
- `full_name` (string, non-empty)
- `cin` (string, non-empty)
- `date_of_birth` (string, YYYY-MM-DD format)

## Running Tests

See comprehensive test cases covering all scenarios:

### Browser Console
Open `index.html`, then in DevTools console:
```javascript
const verifier = new IdentityVerifier();
const result = verifier.verify(userData, nationalIDData);
console.log(result);
```

### Node.js
```bash
node test.js
```

This runs 12 different test scenarios including:
1. Perfect match (approval case)
2. Minor spelling differences (approval case)
3. Name case differences (approval case)
4. Extra spaces (approval case)
5. CIN mismatch (rejection case)
6. DOB mismatch (rejection case)
7. Major name differences (rejection case)
8. Missing fields (rejection case)
9. Invalid date format (rejection case)
10. Empty fields (rejection case)
11. Partial match (2/3 checks passing)
12. Custom similarity threshold

## Security Considerations

- ✅ **Input Validation**: All inputs are validated for type and format
- ✅ **No Modification**: User data is never modified, only compared
- ✅ **Exact Matching for Critical Fields**: CIN and DOB require exact matches
- ✅ **Clear Rejection Reasons**: Never returns vague "invalid" - always explains why
- ✅ **Trusted vs Untrusted Input**: Clearly distinguishes between user-submitted and official data

## Example Responses

### ✅ Approval Case
```json
{
  "status": "valid",
  "confidence": "high",
  "reason": "All verification checks passed",
  "next_action": "approve_account",
  "detailed_checks": {
    "name": {"valid": true, "message": "Names match with 100% similarity"},
    "cin": {"valid": true, "message": "CIN matches exactly"},
    "dob": {"valid": true, "message": "DOB matches exactly"}
  }
}
```

### ❌ Rejection Case (CIN Mismatch)
```json
{
  "status": "invalid",
  "confidence": "high",
  "reason": "Failed: 2/3 checks passed",
  "next_action": "reject_account",
  "detailed_checks": {
    "name": {"valid": true, "message": "Names match with 100% similarity"},
    "cin": {"valid": false, "message": "CIN does not match"},
    "dob": {"valid": true, "message": "DOB matches exactly"}
  }
}
```

### ❌ Rejection Case (Missing Data)
```json
{
  "status": "invalid",
  "confidence": "high",
  "reason": "Missing required user fields: cin",
  "next_action": "reject_account"
}
```

## Performance

- **Fast**: Verification completes in milliseconds
- **Memory Efficient**: No external dependencies, minimal memory footprint
- **Scalable**: Can handle thousands of verifications per second

## Customization

To adjust the name similarity threshold (default: 85%):

```javascript
// Browser or Node.js
// More lenient matching (80% similarity)
const verifier = new IdentityVerifier(0.80);

// Stricter matching (90% similarity)
const verifier = new IdentityVerifier(0.90);
```

## API Endpoints (Node.js Server)

When running `node server.js`, these endpoints are available:

### GET /
Serves the HTML form interface.

### POST /api/verify
Verify identity data.

**Request Body:**
```json
{
  "userData": {
    "full_name": "string",
    "cin": "string",
    "date_of_birth": "YYYY-MM-DD"
  },
  "nationalIDData": {
    "full_name": "string",
    "cin": "string",
    "date_of_birth": "YYYY-MM-DD"
  }
}
```

**Response:**
```json
{
  "status": "valid|invalid",
  "confidence": "high|medium|low",
  "reason": "string",
  "next_action": "approve_account|reject_account",
  "detailed_checks": {
    "name": {"valid": boolean, "message": "string"},
    "cin": {"valid": boolean, "message": "string"},
    "dob": {"valid": boolean, "message": "string"}
  }
}
```

### GET /api/verify/example
Returns an example verification request and response.

### GET /api/health
Health check endpoint.

## License

Internal use only.

## Support

For questions or issues, review the test.js file for common scenarios and solutions.
