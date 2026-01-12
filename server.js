/**
 * Form Validation Server - AnythingLLM Integration
 * 
 * Validates user form data using AnythingLLM + Llama 3.3
 */

const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const HOST = 'localhost';

// AnythingLLM Configuration
const ANYTHINGLLM_CONFIG = {
    url: process.env.ANYTHINGLLM_URL || 'http://localhost:3001',
    apiKey: process.env.ANYTHINGLLM_API_KEY || '',
    workspace: 'validation'
};

/**
 * Create validation prompt for LLM
 */
function createValidationPrompt(userData) {
    return `You are a form data validation expert. Your task is to validate user-submitted form data.

VALIDATION RULES:
1. full_name must be a non-empty string
2. cin must be alphanumeric and at least 5 characters
3. birth_date must be in YYYY-MM-DD format
4. If any field is invalid or missing: STOP validation

User submitted data:
- Full Name: "${userData.full_name || ''}"
- CIN: "${userData.cin || ''}"
- Birth Date: "${userData.birth_date || ''}"

Analyze each field and respond ONLY with valid JSON (no other text):
{
  "form_status": "valid" or "invalid",
  "error_field": "full_name" or "cin" or "birth_date" or null,
  "error_reason": "Brief technical explanation",
  "can_continue_to_verification": true or false,
  "field_details": {
    "full_name": {"valid": true/false, "value": "what you received"},
    "cin": {"valid": true/false, "value": "what you received"},
    "birth_date": {"valid": true/false, "value": "what you received"}
  }
}`;
}

/**
 * Call AnythingLLM for validation
 */
async function validateWithAnythingLLM(userData) {
    return new Promise((resolve, reject) => {
        const prompt = createValidationPrompt(userData);
        const requestBody = JSON.stringify({
            message: prompt,
            mode: 'chat',
            workspace: ANYTHINGLLM_CONFIG.workspace
        });

        const urlObj = new URL(ANYTHINGLLM_CONFIG.url);
        const options = {
            hostname: urlObj.hostname,
            port: urlObj.port || 3001,
            path: '/api/prompt',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': requestBody.length,
                'Authorization': `Bearer ${ANYTHINGLLM_CONFIG.apiKey}`
            },
            timeout: 30000
        };

        const req = http.request(options, (res) => {
            let responseData = '';

            res.on('data', (chunk) => {
                responseData += chunk;
            });

            res.on('end', () => {
                try {
                    const parsed = JSON.parse(responseData);
                    const llmResponse = parsed.response || parsed.message || responseData;
                    
                    // Extract JSON from LLM response
                    const jsonMatch = llmResponse.match(/\{[\s\S]*\}/);
                    if (jsonMatch) {
                        const result = JSON.parse(jsonMatch[0]);
                        resolve(result);
                    } else {
                        reject(new Error('No JSON found in LLM response'));
                    }
                } catch (error) {
                    reject(error);
                }
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        req.on('timeout', () => {
            req.destroy();
            reject(new Error('AnythingLLM request timeout'));
        });

        req.write(requestBody);
        req.end();
    });
}

/**
 * Fallback validation (if AnythingLLM is unavailable)
 */
function fallbackValidation(userData) {
    const errors = [];
    let errorField = null;

    // Validate full_name
    if (!userData.full_name || userData.full_name.trim().length === 0) {
        errors.push('full_name is empty');
        errorField = 'full_name';
    }

    // Validate CIN
    if (!userData.cin || userData.cin.trim().length < 5) {
        errors.push('cin must be at least 5 characters');
        errorField = 'cin';
    } else if (!/^[a-zA-Z0-9]+$/.test(userData.cin)) {
        errors.push('cin must be alphanumeric');
        errorField = 'cin';
    }

    // Validate birth_date
    if (!userData.birth_date || !/^\d{4}-\d{2}-\d{2}$/.test(userData.birth_date)) {
        errors.push('birth_date must be in YYYY-MM-DD format');
        errorField = 'birth_date';
    }

    const isValid = errors.length === 0;

    return {
        form_status: isValid ? 'valid' : 'invalid',
        error_field: errorField,
        error_reason: errors.join('; ') || 'All fields are valid',
        can_continue_to_verification: isValid
    };
}

/**
 * HTTP Server
 */
const server = http.createServer(async (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    const pathname = parsedUrl.pathname;

    // CORS Headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    // Serve index.html
    if (pathname === '/' && req.method === 'GET') {
        const indexPath = path.join(__dirname, 'index.html');
        fs.readFile(indexPath, 'utf8', (err, data) => {
            if (err) {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'HTML file not found' }));
                return;
            }
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data);
        });
        return;
    }

    // Serve validator.js
    if (pathname === '/validator.js' && req.method === 'GET') {
        const jsPath = path.join(__dirname, 'validator.js');
        fs.readFile(jsPath, 'utf8', (err, data) => {
            if (err) {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'JS file not found' }));
                return;
            }
            res.writeHead(200, { 'Content-Type': 'application/javascript' });
            res.end(data);
        });
        return;
    }

    // API: POST /api/validate
    if (pathname === '/api/validate' && req.method === 'POST') {
        let body = '';

        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', async () => {
            try {
                const userData = JSON.parse(body);
                console.log('Validating form data:', userData);

                let result;

                // Try AnythingLLM first
                if (ANYTHINGLLM_CONFIG.apiKey) {
                    try {
                        result = await validateWithAnythingLLM(userData);
                        console.log('✅ AnythingLLM validation successful');
                    } catch (error) {
                        console.warn('⚠️ AnythingLLM validation failed, using fallback:', error.message);
                        result = fallbackValidation(userData);
                    }
                } else {
                    console.log('ℹ️ No API key set, using fallback validation');
                    result = fallbackValidation(userData);
                }

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify(result, null, 2));
            } catch (error) {
                console.error('Validation error:', error);
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({
                    form_status: 'invalid',
                    error_field: 'system',
                    error_reason: 'Server error: ' + error.message,
                    can_continue_to_verification: false
                }));
            }
        });
        return;
    }

    // Health check
    if (pathname === '/api/health' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'ok',
            service: 'Form Validator',
            anythingllm: ANYTHINGLLM_CONFIG.url,
            apiKeySet: !!ANYTHINGLLM_CONFIG.apiKey
        }));
        return;
    }

    // 404
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, HOST, () => {
    console.log('\n' + '='.repeat(70));
    console.log('📋 Form Validation Server (AnythingLLM + Llama 3.3)');
    console.log('='.repeat(70));
    console.log(`\n✅ Server running at http://${HOST}:${PORT}`);
    console.log(`\n🤖 AnythingLLM Configuration:`);
    console.log(`   URL: ${ANYTHINGLLM_CONFIG.url}`);
    console.log(`   API Key: ${ANYTHINGLLM_CONFIG.apiKey ? '✅ Set' : '❌ Not set'}`);
    console.log(`\n📍 Endpoints:`);
    console.log(`   GET  http://${HOST}:${PORT}/          - HTML form`);
    console.log(`   POST http://${HOST}:${PORT}/api/validate - Validate form data`);
    console.log(`   GET  http://${HOST}:${PORT}/api/health   - Health check\n`);
    console.log('='.repeat(70) + '\n');
});

process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');
    server.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});
