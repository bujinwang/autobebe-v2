import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from '../LandingPage';
import Contact from './Contact';
import Platforms from './Platforms';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import contactService from '../../services/contactService';

jest.mock('../../services/contactService', () => ({ sendSupportMessage: jest.fn() }));
const send = contactService.sendSupportMessage as jest.MockedFunction<typeof contactService.sendSupportMessage>;

beforeEach(() => {
  jest.clearAllMocks();
  window.scrollTo = jest.fn();
  HTMLElement.prototype.scrollIntoView = jest.fn();
});

test('the public site leads with AI services and keeps clinic and product access', () => {
  render(<MemoryRouter><LandingPage /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Enterprise AI');
  expect(screen.getByText('AI security & governance')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Our apps' })).toHaveAttribute('href', '/platforms');
  expect(screen.getAllByRole('link', { name: 'Clinic sign-in' })[0]).toHaveAttribute('href', '/login');
  fireEvent.click(screen.getByRole('link', { name: 'Security' }));
  expect(screen.getByText('Keep control of your data').closest('section')).toHaveFocus();
});

test('menu supports dismissal by keyboard', () => {
  render(<MemoryRouter><LandingPage /></MemoryRouter>);
  const menu = screen.getByRole('button', { name: 'Open navigation' });
  fireEvent.click(menu);
  expect(menu).toHaveAttribute('aria-expanded', 'true');
  fireEvent.keyDown(menu, { key: 'Escape' });
  expect(menu).toHaveAttribute('aria-expanded', 'false');
  expect(menu).toHaveFocus();
});

test('both product listings and the clinic sign-in remain accessible', () => {
  render(<MemoryRouter><Platforms /></MemoryRouter>);
  const stores = screen.getAllByRole('link', { name: 'App Store' });
  expect(stores[0]).toHaveAttribute('href', expect.stringContaining('6743717260'));
  expect(stores[1]).toHaveAttribute('href', expect.stringContaining('6744707751'));
  expect(screen.getByRole('link', { name: 'Clinic sign-in' })).toHaveAttribute('href', '/login');
});

test('demo requests use the enquiry service and retain the draft on failed delivery', async () => {
  send.mockResolvedValueOnce({ success: false, message: 'failed' })
      .mockResolvedValueOnce({ success: true, message: 'sent' });
  render(<MemoryRouter initialEntries={['/contact?topic=demo']}><Contact /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Sam' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'sam@example.org' } });
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Product questions' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
  expect(send).toHaveBeenCalledWith({
    name: 'Sam', email: 'sam@example.org', subject: 'Product demo', message: 'Product questions',
  });
  expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t confirm delivery');
  expect(screen.getByLabelText('Message')).toHaveValue('Product questions');
  fireEvent.click(screen.getByRole('button', { name: 'Send message' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Message sent');
});
