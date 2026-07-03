async function main() {
  const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:3000'
  const requestTimeoutMs = Number(process.env.E2E_REQUEST_TIMEOUT_MS) || 90000
  const email = `audit_${Date.now()}@example.com`
  const password = 'Test123!'
  const username = `audit_${Date.now()}`
  let cookie = ''

  async function readBody(response) {
    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      return response.json()
    }
    return response.text()
  }

  async function request(path, options = {}) {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), requestTimeoutMs)

    const response = await fetch(baseUrl + path, {
      ...options,
      signal: controller.signal,
      headers: {
        ...(options.headers || {}),
        ...(cookie ? { cookie } : {})
      }
    })
    clearTimeout(timeoutId)

    const setCookie = response.headers.get('set-cookie')
    if (setCookie) {
      cookie = setCookie.split(';')[0]
    }

    const body = await readBody(response)
    return { status: response.status, headers: response.headers, body }
  }

  const register = await request('/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, email, password })
  })
  console.log('register', register.status, register.body.message)

  const me = await request('/api/auth/get-me')
  console.log('get-me', me.status, me.body.user?.email)

  cookie = 'token=invalid'
  const invalidJwt = await request('/api/auth/get-me')
  console.log('invalid-jwt', invalidJwt.status, invalidJwt.body.message)

  cookie = register.headers.get('set-cookie')?.split(';')[0] || cookie

  const invalidFile = new File([Buffer.from('plain text')], 'resume.txt', { type: 'text/plain' })
  const invalidForm = new FormData()
  invalidForm.append('jobDescription', 'Frontend engineer role requiring React, Node.js, and API integration.')
  invalidForm.append('selfDescription', 'Senior frontend engineer with 5+ years of experience building React applications.')
  invalidForm.append('resume', invalidFile)
  const invalidUpload = await request('/api/interview/', {
    method: 'POST',
    body: invalidForm
  })
  console.log('invalid-upload', invalidUpload.status, invalidUpload.body.message)

  const list = await request('/api/interview/')
  console.log('reports', list.status, Array.isArray(list.body.interviewReports) ? list.body.interviewReports.length : 'no-array')

  if (process.env.RUN_AI_E2E !== 'true') {
    console.log('ai-e2e skipped set RUN_AI_E2E=true to verify Gemini-backed report and PDF routes')
    return
  }

  const upload = await request('/api/interview/', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      jobDescription: 'Frontend engineer role requiring React, Node.js, and API integration.',
      selfDescription: 'Senior frontend engineer with 5+ years of experience building React applications.'
    })
  })
  console.log('upload', upload.status, upload.body.message, upload.body.interviewReport?._id || upload.body.error || 'no-id')

  const reportId = upload.body.interviewReport?._id
  if (reportId) {
    const report = await request(`/api/interview/report/${reportId}`)
    console.log('report-by-id', report.status, report.body.interviewReport?._id)

    const pdfResponse = await fetch(baseUrl + `/api/interview/resume/pdf/${reportId}`, {
      method: 'POST',
      headers: { cookie },
      signal: AbortSignal.timeout(requestTimeoutMs)
    })
    const pdfContentType = pdfResponse.headers.get('content-type')
    const pdfBufferOut = await pdfResponse.arrayBuffer()
    console.log('resume-pdf', pdfResponse.status, pdfContentType, pdfBufferOut.byteLength)
  }
}

main().catch(err => {                                                                         
  console.error(err)
  process.exit(1)
})
