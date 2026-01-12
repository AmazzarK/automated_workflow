/**
 * Form Data Validator - Client Side
 * 
 * Extracts user data from HTML form and sends to server for validation
 */

class FormValidator {
    constructor(config = {}) {
        this.formSelector = config.formSelector || '#userForm';
        this.apiUrl = config.apiUrl || '/api/validate';
        this.fieldSelectors = {
            full_name: config.fullNameSelector || '#fullName',
            cin: config.cinSelector || '#cin',
            birth_date: config.birthDateSelector || '#birthDate'
        };
    }

    /**
     * Extract form data from HTML elements
     */
    extractFormData() {
        const data = {};
        for (const [field, selector] of Object.entries(this.fieldSelectors)) {
            const element = document.querySelector(selector);
            if (element) {
                data[field] = (element.value || element.innerHTML || '').trim();
            }
        }
        return data;
    }

    /**
     * Send form data to server for validation
     */
    async validate() {
        const formData = this.extractFormData();
        
        // Show loading
        this.showLoading(true);

        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();
            this.showLoading(false);

            return this.handleValidationResult(result);
        } catch (error) {
            console.error('Validation error:', error);
            this.showLoading(false);
            return {
                form_status: 'invalid',
                error_field: 'system',
                error_reason: error.message,
                can_continue_to_verification: false
            };
        }
    }

    /**
     * Handle validation result
     */
    handleValidationResult(result) {
        console.log('Validation Result:', result);
        this.displayResult(result);
        return result;
    }

    /**
     * Display validation result to user
     */
    displayResult(result) {
        const resultDiv = document.getElementById('validationResult');
        if (!resultDiv) return;

        if (result.form_status === 'valid') {
            resultDiv.innerHTML = `
                <div style="padding: 15px; border-radius: 5px; background: #4caf5020; border-left: 5px solid #4caf50;">
                    <h4>✅ Form Valid</h4>
                    <p>All fields are correctly formatted. Ready for verification.</p>
                </div>
            `;
        } else {
            resultDiv.innerHTML = `
                <div style="padding: 15px; border-radius: 5px; background: #f4433620; border-left: 5px solid #f44336;">
                    <h4>❌ Validation Error</h4>
                    <p><strong>Field:</strong> ${result.error_field}</p>
                    <p><strong>Issue:</strong> ${result.error_reason}</p>
                </div>
            `;
        }
        resultDiv.style.display = 'block';
    }

    /**
     * Show/hide loading indicator
     */
    showLoading(show) {
        const loader = document.getElementById('validatingLoader');
        if (loader) {
            loader.style.display = show ? 'block' : 'none';
        }
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    const validator = new FormValidator();

    // Attach to form submit
    const form = document.getElementById('userForm');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const result = await validator.validate();
            
            if (result.can_continue_to_verification) {
                console.log('✅ Data is valid! Can proceed to verification');
                // Proceed to next step (verification with AI)
                window.location.href = '/verification';
            }
        });
    }

    // Or attach to validate button
    const validateBtn = document.getElementById('validateBtn');
    if (validateBtn) {
        validateBtn.addEventListener('click', () => validator.validate());
    }
});
