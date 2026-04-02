export const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body)

    if (!result.success) {
        return res.status(400).json({
            message: "Validation error occured",
            errors: result.error.format()
        })
    }

    req.validatedData = result.data
    next()
}