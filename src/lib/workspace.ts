export interface WorkspaceActionResult {
  id: string;
  url?: string;
  summary: string;
}

async function workspaceFetch<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error?.message || data?.error || `Google Workspace API error (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

// 1. Google Calendar
export async function listCalendarEvents(token: string) {
  const timeMin = new Date().toISOString();
  return workspaceFetch<{ items?: any[] }>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(timeMin)}&maxResults=10&singleEvents=true&orderBy=startTime`,
    token
  );
}

export async function createCalendarEvent(
  token: string,
  payload: {
    summary: string;
    location: string;
    description: string;
    startIso: string;
    endIso: string;
    attendeeEmail?: string;
  }
): Promise<WorkspaceActionResult> {
  const body: any = {
    summary: payload.summary,
    location: payload.location,
    description: payload.description,
    start: { dateTime: payload.startIso },
    end: { dateTime: payload.endIso },
  };
  if (payload.attendeeEmail) {
    body.attendees = [{ email: payload.attendeeEmail }];
  }
  const created = await workspaceFetch<any>(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    token,
    { method: 'POST', body: JSON.stringify(body) }
  );
  return {
    id: created.id,
    url: created.htmlLink,
    summary: `Calendar event scheduled: ${payload.summary}`,
  };
}

// 2. Gmail
export async function listGmailMessages(token: string) {
  return workspaceFetch<{ messages?: { id: string; threadId: string }[] }>(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=8',
    token
  );
}

export async function sendGmailMessage(
  token: string,
  payload: { to: string; subject: string; body: string }
): Promise<WorkspaceActionResult> {
  const rfc2822 = [
    `To: ${payload.to}`,
    `Subject: ${payload.subject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    payload.body,
  ].join('\r\n');

  const base64Url = btoa(unescape(encodeURIComponent(rfc2822)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const sent = await workspaceFetch<any>(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    token,
    { method: 'POST', body: JSON.stringify({ raw: base64Url }) }
  );
  return {
    id: sent.id,
    summary: `Email sent via Gmail to ${payload.to}`,
  };
}

// 3. Google Docs
export async function createProposalGoogleDoc(
  token: string,
  payload: { title: string; contentText: string }
): Promise<WorkspaceActionResult> {
  const doc = await workspaceFetch<any>(
    'https://docs.googleapis.com/v1/documents',
    token,
    { method: 'POST', body: JSON.stringify({ title: payload.title }) }
  );
  await workspaceFetch<any>(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(doc.documentId)}:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: 1 },
              text: payload.contentText,
            },
          },
        ],
      }),
    }
  );
  return {
    id: doc.documentId,
    url: `https://docs.google.com/document/d/${doc.documentId}/edit`,
    summary: `Google Doc proposal created: ${payload.title}`,
  };
}

// 4. Google Sheets
export async function createPortScheduleSheet(
  token: string,
  payload: { title: string; rows: (string | number)[][] }
): Promise<WorkspaceActionResult> {
  const sheet = await workspaceFetch<any>(
    'https://sheets.googleapis.com/v4/spreadsheets',
    token,
    { method: 'POST', body: JSON.stringify({ properties: { title: payload.title } }) }
  );
  const firstSheetTitle = sheet?.sheets?.[0]?.properties?.title || 'Sheet1';
  const range = `${firstSheetTitle}!A1`;
  await workspaceFetch<any>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheet.spreadsheetId)}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
    token,
    {
      method: 'PUT',
      body: JSON.stringify({ values: payload.rows }),
    }
  );
  return {
    id: sheet.spreadsheetId,
    url: sheet.spreadsheetUrl,
    summary: `Google Sheet exported: ${payload.title}`,
  };
}

// 5. Google Tasks
export async function syncTasksToGoogleTasks(
  token: string,
  payload: { listTitle: string; taskTitles: string[] }
): Promise<WorkspaceActionResult> {
  const lists = await workspaceFetch<{ items?: { id: string; title: string }[] }>(
    'https://tasks.googleapis.com/tasks/v1/users/@me/lists',
    token
  );
  let targetList = lists.items?.find((l) => l.title === payload.listTitle);
  if (!targetList) {
    targetList = await workspaceFetch<{ id: string; title: string }>(
      'https://tasks.googleapis.com/tasks/v1/users/@me/lists',
      token,
      { method: 'POST', body: JSON.stringify({ title: payload.listTitle }) }
    );
  }
  for (const title of payload.taskTitles) {
    await workspaceFetch<any>(
      `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(targetList.id)}/tasks`,
      token,
      { method: 'POST', body: JSON.stringify({ title }) }
    );
  }
  return {
    id: targetList.id,
    summary: `Synced ${payload.taskTitles.length} checklist items to Google Tasks (${payload.listTitle})`,
  };
}

// 6. Google Forms
export async function createFeedbackGoogleForm(
  token: string,
  payload: { title: string; referenceCode: string }
): Promise<WorkspaceActionResult> {
  const form = await workspaceFetch<any>(
    'https://forms.googleapis.com/v1/forms',
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        info: {
          title: payload.title,
          documentTitle: `Twin Technologies — ${payload.referenceCode} Closeout Survey`,
        },
      }),
    }
  );
  await workspaceFetch<any>(
    `https://forms.googleapis.com/v1/forms/${encodeURIComponent(form.formId)}:batchUpdate`,
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            createItem: {
              item: {
                title: 'How satisfied were you with our technician and installation quality? (1-5)',
                questionItem: {
                  question: {
                    required: true,
                    scaleQuestion: { low: 1, high: 5, lowLabel: 'Needs Attention', highLabel: 'Exceptional' },
                  },
                },
              },
              location: { index: 0 },
            },
          },
          {
            createItem: {
              item: {
                title: 'Additional feedback on your cabling, CCTV, VoIP, POS, or Wi-Fi deployment:',
                questionItem: {
                  question: {
                    required: false,
                    textQuestion: { paragraph: true },
                  },
                },
              },
              location: { index: 1 },
            },
          },
        ],
      }),
    }
  );
  return {
    id: form.formId,
    url: form.responderUri,
    summary: `Google Form created for ${payload.referenceCode}`,
  };
}

// 7. Google Contacts (People API)
export async function syncClientToGoogleContacts(
  token: string,
  payload: { name: string; email: string; phone: string; company?: string }
): Promise<WorkspaceActionResult> {
  const nameParts = payload.name.trim().split(/\s+/);
  const givenName = nameParts[0] || payload.name;
  const familyName = nameParts.slice(1).join(' ');

  const created = await workspaceFetch<any>(
    'https://people.googleapis.com/v1/people:createContact',
    token,
    {
      method: 'POST',
      body: JSON.stringify({
        names: [{ givenName, familyName }],
        emailAddresses: [{ value: payload.email, type: 'work' }],
        phoneNumbers: payload.phone ? [{ value: payload.phone, type: 'work' }] : [],
        organizations: payload.company ? [{ name: payload.company, type: 'work' }] : [],
      }),
    }
  );
  return {
    id: created.resourceName || 'contact-created',
    summary: `Synced ${payload.name} to Google Contacts`,
  };
}
