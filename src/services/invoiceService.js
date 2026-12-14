import api from './api'
import API from './apiEndpoints'

const unwrapList = (payload) => {
  if (Array.isArray(payload)) return { items: payload, pagination: {} }

  return {
    items: payload?.items ?? payload?.invoices ?? [],
    pagination: payload?.pagination ?? {},
  }
}

export const getInvoices = async (params = {}) => {
  try {
    const { data } = await api.get(API.INVOICES.LIST, {
      params: { page: 1, limit: 10, ...params },
    })
    return unwrapList(data.data)
  } catch (error) {
    if (error.status === 404) {
      return { items: [], pagination: {} }
    }
    throw error
  }
}

export const createInvoice = async (payload) => {
  const { data } = await api.post(API.INVOICES.CREATE, payload)
  return data.data.invoice ?? data.data
}

export const addInvoicePayment = async (id, payload) => {
  const { data } = await api.post(API.INVOICES.PAYMENTS(id), payload)
  return data.data
}

export const getInvoice = async (id) => {
  const { data } = await api.get(API.INVOICES.DETAIL(id))
  return data.data.invoice ?? data.data
}

export const getInvoicePdfBlob = async (id) => {
  try {
    const { data } = await api.get(API.INVOICES.PDF(id), {
      responseType: 'blob',
    })
    return data
  } catch (error) {
    const responseData = error.response?.data
    if (!(responseData instanceof Blob)) throw error

    let payload
    try {
      payload = JSON.parse(await responseData.text())
    } catch {
      throw error
    }

    throw new Error(payload?.message || error.message)
  }
}

export const downloadInvoicePdf = async (id) => getInvoicePdfBlob(id)
