// const user = require('../models/userModel');
const User = require('../models/User');
const register = async(req,res)=>{
    try{
        const {name,email,password}=req.body
        const existingUser=await user.findOne({email})
        if(existingUser){
            return res.status(400).json({message:"User already exists"})
        }
        const hashedPassword = bcrypt.hash(password)
        const user = await User.create({
            name , 
            email ,
            password : hashedPassword
        })
        res.status(201).json({
            msg : "User registered successfully",
            user
        })

    }catch(error){
        res.status(500).json({message:error.message})
    }
}
module.exports = {register}