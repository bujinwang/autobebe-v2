import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ProjectChat from './ProjectChat';
import contactService from '../services/contactService';
import { localReply } from './conversation';

jest.mock('../services/contactService', () => ({ sendSupportMessage: jest.fn() }));
const send = contactService.sendSupportMessage as jest.Mock;
const network = jest.fn();
const mockResponse = (data: object) => ({ ok: true, json: async () => data });

beforeEach(() => {
  network.mockReset();
  send.mockReset();
  global.fetch = network;
  Object.assign(HTMLDialogElement.prototype, {
    showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); },
    close(this: HTMLDialogElement) { this.removeAttribute('open'); this.dispatchEvent(new Event('close')); },
  });
});

function openChat() {
  render(<ProjectChat />);
  fireEvent.click(screen.getByRole('button', { name: 'Ask about a project' }));
}

test('local guide works without provider and drafts an editable, opt-in request', async () => {
  network.mockResolvedValueOnce(mockResponse({ enabled: false }));
  openChat();
  fireEvent.click(await screen.findByText('Can we automate invoice entry?'));
  expect(screen.getByText(/keep payment approval manual/)).toBeVisible();
  const input = screen.getByLabelText('Project question');
  fireEvent.change(input, { target: { value: '300 invoices per month, 5 minutes each' } });
  fireEvent.click(screen.getByLabelText('Send question'));
  expect(screen.getByText(/25 staff hours per month/)).toBeVisible();
  fireEvent.change(input, { target: { value: 'Can Bert give a quote?' } });
  fireEvent.click(screen.getByLabelText('Send question'));
  fireEvent.click(screen.getByText('Review a brief for Bert'));
  expect((screen.getByLabelText('Project brief') as HTMLTextAreaElement).value).toContain('300 invoices');
  expect(send).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Project brief'), { target: { value: 'Review our invoice workflow' } });
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Alex' } });
  fireEvent.change(screen.getByLabelText('Reply email'), { target: { value: 'alex@example.org' } });
  send.mockResolvedValueOnce({ success: false }).mockResolvedValueOnce({ success: true });
  fireEvent.click(screen.getByText('Send brief to Bert'));
  expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t confirm');
  expect(screen.getByLabelText('Project brief')).toHaveValue('Review our invoice workflow');
  const copy = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText: copy}});
  fireEvent.click(screen.getByText('Copy message'));
  expect(await screen.findByText('Copied')).toBeVisible();
  expect(copy).toHaveBeenCalledWith('Review our invoice workflow');
  expect(send).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText('Send brief to Bert'));
  expect(await screen.findByText('Brief sent to Bert')).toBeVisible();
  expect(send).toHaveBeenLastCalledWith({
    name: 'Alex', email: 'alex@example.org', subject: 'Project brief for Bert Wang', message: 'Review our invoice workflow',
  });
  expect(network).toHaveBeenCalledTimes(1);
});

test('explicit consent, sensitive text block, multi-turn chat and a direct handoff', async () => {
  network.mockResolvedValueOnce(mockResponse({ enabled: true }));
  openChat();
  expect(await screen.findByText(/possibly outside Canada/)).toBeVisible();
  expect(screen.queryByLabelText('Project question')).toBeNull();
  fireEvent.click(screen.getByText('Start DeepSeek chat'));
  const input = screen.getByLabelText('Project question');
  fireEvent.change(input, { target: { value: 'test@example.org' } });
  fireEvent.click(screen.getByLabelText('Send question'));
  expect(screen.getByRole('alert')).toHaveTextContent('Remove contact details');
  expect(network).toHaveBeenCalledTimes(1);
  network.mockResolvedValue(mockResponse({ topic: 'billing', answer: 'Test a small sample.', refer: false, brief: 'We use QuickBooks.' }));
  fireEvent.click(screen.getByText('Can we automate invoice entry?'));
  expect(await screen.findByText('Test a small sample.')).toBeVisible();
  fireEvent.change(input, { target: { value: 'We use QuickBooks.' } });
  fireEvent.click(screen.getByLabelText('Send question'));
  await waitFor(() => expect(screen.getAllByText('Test a small sample.')).toHaveLength(2));
  expect(network.mock.calls[2][1].credentials).toBe('omit');
  expect(JSON.parse(network.mock.calls[2][1].body)).toEqual({
    consent: true, question: 'We use QuickBooks.',
    history: [{ question: 'Can we automate invoice entry?', answer: 'Test a small sample.' }],
  });
  fireEvent.change(input, { target: { value: 'Speak to Bert' } });
  fireEvent.click(screen.getByLabelText('Send question'));
  expect(screen.getByText('Review a brief for Bert')).toBeVisible();
  expect(network).toHaveBeenCalledTimes(3);
  expect(send).not.toHaveBeenCalled();
});

test('provider failure moves to the local guide without a second provider request', async () => {
  network.mockResolvedValueOnce(mockResponse({ enabled: true })).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(mockResponse({ enabled: false }));
  openChat();
  fireEvent.click(await screen.findByText('Start DeepSeek chat'));
  fireEvent.click(screen.getByText('What has Bert built before?'));
  expect(await screen.findByText(/AI unavailable/)).toBeVisible();
  expect(screen.getByText(/former CTO/)).toBeVisible();
  fireEvent.click(screen.getByLabelText('Clear and start over'));
  expect(screen.queryByText(/former CTO/)).toBeNull();
  expect(await screen.findByText('Guided answers')).toBeVisible();
});

test('professional experience and pilot ideas are separate', () => {
  expect(localReply('What security experience does Bert have?', []).answer).toContain('Zero Trust');
  expect(localReply('Tell me about his résumé', []).answer).toContain('mentored');
  expect(localReply('Has Bert worked on integrations?', []).answer).toContain('Saskatchewan Blue Cross');
  expect(localReply('Can we search SharePoint?', []).answer).toContain('approved folder');
});

test('a failed follow-up keeps the case study context and lets the visitor resume AI', async () => {
  const reply = { topic: 'claims', answer: 'Five minutes to one.', refer: false, brief: '' };
  network.mockResolvedValueOnce(mockResponse({ enabled: true }))
    .mockResolvedValueOnce(mockResponse(reply)).mockResolvedValueOnce({ok: false, status: 503})
    .mockResolvedValueOnce(mockResponse({ ...reply, answer: 'Staff reviewed each claim.' }));
  openChat();
  fireEvent.click(await screen.findByText('Start DeepSeek chat'));
  const askQuestion = (value: string) => {
    fireEvent.change(screen.getByLabelText('Project question'), { target: {value} });
    fireEvent.click(screen.getByLabelText('Send question'));
  };
  askQuestion('Tell me about the claims case study');
  await screen.findByText(reply.answer);
  askQuestion('How many minutes did that save per claim?');
  expect(await screen.findByText(/saved four minutes/)).toBeVisible();
  fireEvent.click(screen.getByText(/Resume DeepSeek/));
  expect(network).toHaveBeenCalledTimes(3);
  askQuestion('Who reviewed it?');
  expect(await screen.findByText('Staff reviewed each claim.')).toBeVisible();
  expect(JSON.parse(network.mock.calls[3][1].body).history).toHaveLength(2);
  expect(send).not.toHaveBeenCalled();
});

test('named employers override generic words and handoffs omit unrelated questions', () => {
  const first = localReply('Was Bert CTO at TimeSolv?', []);
  expect(first.answer).toContain('QuickBooks');
  const second = localReply('What claims did he migrate at Alberta Blue Cross?', [first]);
  expect(second.answer).toContain('historical claims');
  expect(localReply('I want to talk to Bert', [first, second]).brief).toBe('');
});
