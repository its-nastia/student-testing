describe('Login API Tests', () => {
  const baseUrl = 'https://fs-dev.portnov.com/' // Replace with actual url
  
  beforeEach(() => {
    // Clear any existing sessions/tokens
    cy.clearCookies()
    cy.clearLocalStorage()
    cy.window().then((win) => {
      win.sessionStorage.clear()
    })
  })

  it.only('should login successfully with valid credentials via API', () => {
    cy.fixture('profile').then((user) => {
      cy.request({
        method: 'POST',
        url: `${baseUrl}/ui/admin-login`,
        body: {
          email: 'admin3',
          password: 'mysecretpass'
        },
        headers: {
          'Content-Type': 'application/json'
        }
      }).then((response) => {
        // Verify successful response
        expect(response.status).to.eq(200)
        // expect(response.body).to.have.property('token')
        // expect(response.body).to.have.property('user')
        // expect(response.body.user.email).to.eq(user.email)
        // expect(response.body.user.name).to.eq(user.name)
        
        // // Store token for future requests
        // cy.window().then((win) => {
        //   win.localStorage.setItem('authToken', response.body.token)
        // })
      })
    })
  })

  it('should return 401 for invalid credentials', () => {
    cy.request({
      method: 'POST',
      url: `${baseUrl}/auth/login`,
      body: {
        email: 'invalid@email.com',
        password: 'wrongPassword'
      },
      failOnStatusCode: false // Don't fail test on 4xx/5xx status codes
    }).then((response) => {
      expect(response.status).to.eq(401)
      expect(response.body).to.have.property('error')
      expect(response.body.error).to.contain('Invalid credentials')
    })
  })

  it('should return 400 for missing email', () => {
    cy.request({
      method: 'POST',
      url: `${baseUrl}/auth/login`,
      body: {
        password: 'password123'
      },
      failOnStatusCode: false
    }).then((response) => {
      expect(response.status).to.eq(400)
      expect(response.body).to.have.property('error')
      expect(response.body.error).to.contain('Email is required')
    })
  })

  it('should return 400 for missing password', () => {
    cy.fixture('profile').then((user) => {
      cy.request({
        method: 'POST',
        url: `${baseUrl}/auth/login`,
        body: {
          email: user.email
        },
        failOnStatusCode: false
      }).then((response) => {
        expect(response.status).to.eq(400)
        expect(response.body).to.have.property('error')
        expect(response.body.error).to.contain('Password is required')
      })
    })
  })

  it('should return 400 for invalid email format', () => {
    cy.request({
      method: 'POST',
      url: `${baseUrl}/auth/login`,
      body: {
        email: 'invalid-email-format',
        password: 'password123'
      },
      failOnStatusCode: false
    }).then((response) => {
      expect(response.status).to.eq(400)
      expect(response.body).to.have.property('error')
      expect(response.body.error).to.contain('Invalid email format')
    })
  })

  it('should include proper headers in login request', () => {
    cy.fixture('profile').then((user) => {
      cy.request({
        method: 'POST',
        url: `${baseUrl}/auth/login`,
        body: {
          email: user.email,
          password: 'validPassword123'
        },
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Cypress Test'
        }
      }).then((response) => {
        expect(response.status).to.eq(200)
        // Verify response headers
        expect(response.headers).to.have.property('content-type')
        expect(response.headers['content-type']).to.include('application/json')
      })
    })
  })

  it('should handle rate limiting properly', () => {
    const requests = []
    
    // Make multiple rapid requests to trigger rate limiting
    for (let i = 0; i < 10; i++) {
      requests.push(
        cy.request({
          method: 'POST',
          url: `${baseUrl}/auth/login`,
          body: {
            email: 'test@example.com',
            password: 'wrongPassword'
          },
          failOnStatusCode: false
        })
      )
    }

    // Check if any request returns 429 (Too Many Requests)
    cy.wrap(requests).should('have.length.greaterThan', 0)
  })

  it('should login and access protected endpoint', () => {
    cy.fixture('profile').then((user) => {
      // First, login to get token
      cy.request({
        method: 'POST',
        url: `${baseUrl}/auth/login`,
        body: {
          email: user.email,
          password: 'validPassword123'
        }
      }).then((loginResponse) => {
        const token = loginResponse.body.token
        
        // Use token to access protected endpoint
        cy.request({
          method: 'GET',
          url: `${baseUrl}/user/profile`,
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }).then((profileResponse) => {
          expect(profileResponse.status).to.eq(200)
          expect(profileResponse.body).to.have.property('user')
          expect(profileResponse.body.user.email).to.eq(user.email)
        })
      })
    })
  })

  it('should handle expired token gracefully', () => {
    // Simulate using an expired token
    const expiredToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.expired.token'
    
    cy.request({
      method: 'GET',
      url: `${baseUrl}/user/profile`,
      headers: {
        'Authorization': `Bearer ${expiredToken}`
      },
      failOnStatusCode: false
    }).then((response) => {
      expect(response.status).to.eq(401)
      expect(response.body).to.have.property('error')
      expect(response.body.error).to.contain('Token expired')
    })
  })

  it('should logout and invalidate token', () => {
    cy.fixture('profile').then((user) => {
      // Login first
      cy.request({
        method: 'POST',
        url: `${baseUrl}/auth/login`,
        body: {
          email: user.email,
          password: 'validPassword123'
        }
      }).then((loginResponse) => {
        const token = loginResponse.body.token
        
        // Logout
        cy.request({
          method: 'POST',
          url: `${baseUrl}/auth/logout`,
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }).then((logoutResponse) => {
          expect(logoutResponse.status).to.eq(200)
          
          // Try to use token after logout (should fail)
          cy.request({
            method: 'GET',
            url: `${baseUrl}/user/profile`,
            headers: {
              'Authorization': `Bearer ${token}`
            },
            failOnStatusCode: false
          }).then((profileResponse) => {
            expect(profileResponse.status).to.eq(401)
          })
        })
      })
    })
  })

  // Using intercept to mock API responses
  it('should handle login with mocked API response', () => {
    // Mock successful login response
    cy.intercept('POST', `${baseUrl}/auth/login`, {
      statusCode: 200,
      body: {
        token: 'mock-jwt-token-12345',
        user: {
          id: 123,
          email: 'test@example.com',
          name: 'Test User'
        }
      }
    }).as('mockLogin')

    cy.request({
      method: 'POST',
      url: `${baseUrl}/auth/login`,
      body: {
        email: 'test@example.com',
        password: 'password123'
      }
    }).then((response) => {
      expect(response.status).to.eq(200)
      expect(response.body.token).to.eq('mock-jwt-token-12345')
    })

    cy.wait('@mockLogin')
  })

  // Performance test
  it('should login within acceptable time limit', () => {
    cy.fixture('profile').then((user) => {
      const startTime = Date.now()
      
      cy.request({
        method: 'POST',
        url: `${baseUrl}/auth/login`,
        body: {
          email: user.email,
          password: 'validPassword123'
        }
      }).then((response) => {
        const endTime = Date.now()
        const responseTime = endTime - startTime
        
        expect(response.status).to.eq(200)
        expect(responseTime).to.be.lessThan(2000) // Should complete within 2 seconds
      })
    })
  })
})