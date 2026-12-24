import axios from 'axios';
import { API_BASE_URL } from '../config';

interface ContactFormData {
  name: string;
  email: string;
  subject: string;
  message: string;
}

interface ContactResponse {
  success: boolean;
  message: string;
  error?: string;
}

// This is a public form. Never use the authenticated clinic client's interceptors.
const contactService = {
  async sendSupportMessage(formData: ContactFormData): Promise<ContactResponse> {
    const response = await axios.post<ContactResponse>(API_BASE_URL + '/support/message', formData, {
      timeout: 20000, withCredentials: false,
    });
    return response.data;
  },
};

export default contactService;
