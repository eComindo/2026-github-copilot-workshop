const text = { type: 'string' };
const quantity = {
  anyOf: [{ type: 'number' }, { type: 'string' }],
  description: 'A numeric value.',
};

const requisitionBody = {
  type: 'object',
  required: ['requesterName', 'departmentName', 'title', 'lines'],
  properties: {
    requesterName: text,
    departmentName: text,
    title: text,
    notes: text,
    neededByDate: { type: 'string', format: 'date' },
    lines: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['itemCode', 'itemName', 'qtyRequested', 'uom', 'siteCode'],
        properties: {
          itemCode: text,
          itemName: text,
          qtyRequested: quantity,
          uom: text,
          estUnitPrice: quantity,
          siteCode: text,
          requiredDate: { type: 'string', format: 'date' },
          budgetCenter: text,
        },
      },
    },
  },
};

const purchaseOrderBody = {
  type: 'object',
  required: ['vendorName', 'lines'],
  properties: {
    vendorName: text,
    lines: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['prLineId', 'itemCode', 'itemName', 'qtyOrdered', 'uom', 'siteCode'],
        properties: {
          prLineId: { type: 'string', format: 'uuid' },
          itemCode: text,
          itemName: text,
          qtyOrdered: quantity,
          uom: text,
          unitPrice: quantity,
          siteCode: text,
          requiredDate: { type: 'string', format: 'date' },
        },
      },
    },
  },
};

const createBodies = {
  '/api/requisitions': requisitionBody,
  '/api/purchase-orders': purchaseOrderBody,
};

export default {
  openapi: {
    info: {
      title: 'Procurement API',
      version: '1.0.0',
    },
  },
  transform: ({ schema, url, route }) => {
    const body = route.method === 'POST' && createBodies[url];
    if (!body) return { schema, url };

    return {
      url,
      schema: {
        ...schema,
        body,
        response: {
          201: { type: 'object', description: 'Created successfully' },
          422: {
            type: 'object',
            description: 'Validation failed',
            properties: { message: text },
          },
        },
      },
    };
  },
};
